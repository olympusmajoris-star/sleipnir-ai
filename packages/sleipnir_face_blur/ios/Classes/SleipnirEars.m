#import "SleipnirEars.h"
#import <AVFoundation/AVFoundation.h>
#import "SherpaOnnxApi.h"

// Finds Odin's name with a small wake-word model that runs inside the app (sherpa-onnx,
// Apache 2.0). It does not use Siri, Dictation or Apple's speech service, so it works
// whatever those settings are, and no sound ever leaves the phone.
// Everything below is used on _queue only, except the atomic counters.
@interface SleipnirEars ()
@property(atomic, assign) NSInteger buffers;
@property(atomic, assign) NSInteger waiting;
@property(atomic, assign) float peak;
@end

// "Odin" the way people say it, in the model's own word pieces. One per line.
static const char *kSFBNames = "\u2581O D IN\n\u2581O D EN\n\u2581OH \u2581DI N\n\u2581O \u2581DI N\n";

@implementation SleipnirEars {
  FlutterMethodChannel *_channel;
  dispatch_queue_t _queue;
  AVAudioEngine *_engine;
  const SherpaOnnxKeywordSpotter *_spotter;
  const SherpaOnnxOnlineStream *_stream;
  NSInteger _run;  // changes on every start and stop
  NSInteger _dropped;
  float _level;    // how loud things are lately
  float _gain;     // brings a quiet voice up to a steady level
  double _quiet;   // seconds of quiet so far
  double _fed;     // seconds of sound given to the current stream
}

- (instancetype)initWithChannel:(FlutterMethodChannel *)channel {
  self = [super init];
  if (self) {
    _channel = channel;
    _queue = dispatch_queue_create("sleipnir.ears", DISPATCH_QUEUE_SERIAL);
    NSNotificationCenter *center = [NSNotificationCenter defaultCenter];
    [center addObserver:self
               selector:@selector(engineChanged:)
                   name:AVAudioEngineConfigurationChangeNotification
                 object:nil];
    [center addObserver:self
               selector:@selector(interrupted:)
                   name:AVAudioSessionInterruptionNotification
                 object:nil];
    [center addObserver:self
               selector:@selector(servicesReset:)
                   name:AVAudioSessionMediaServicesWereResetNotification
                 object:nil];
  }
  return self;
}

- (void)dealloc {
  [[NSNotificationCenter defaultCenter] removeObserver:self];
}

- (void)send:(NSString *)method args:(id)args {
  FlutterMethodChannel *channel = _channel;
  dispatch_async(dispatch_get_main_queue(), ^{
    [channel invokeMethod:method arguments:args];
  });
}

- (void)handleMethodCall:(FlutterMethodCall *)call result:(FlutterResult)result {
  if ([@"ask" isEqualToString:call.method]) {
    [self ask:result];
  } else if ([@"start" isEqualToString:call.method]) {
    dispatch_async(_queue, ^{
      NSDictionary *answer = [self start];
      dispatch_async(dispatch_get_main_queue(), ^{ result(answer); });
    });
  } else if ([@"stop" isEqualToString:call.method]) {
    dispatch_async(_queue, ^{
      [self tearDown];
      dispatch_async(dispatch_get_main_queue(), ^{ result(@YES); });
    });
  } else {
    result(FlutterMethodNotImplemented);
  }
}

- (void)ask:(FlutterResult)result {
  [[AVAudioSession sharedInstance] requestRecordPermission:^(BOOL granted) {
    dispatch_async(dispatch_get_main_queue(), ^{
      result(@{@"ok" : @(granted), @"why" : granted ? @"" : @"microphone permission refused"});
    });
  }];
}

- (NSDictionary *)fail:(NSString *)step why:(NSString *)why {
  [self tearDown];
  return @{@"ok" : @NO, @"step" : step, @"why" : why ?: @""};
}

- (NSString *)describe:(NSError *)error {
  if (error == nil) return @"unknown";
  return [NSString stringWithFormat:@"%@ %ld %@", error.domain, (long)error.code,
                                    error.localizedDescription];
}

- (NSString *)fileNamed:(NSString *)name type:(NSString *)type {
  NSBundle *home = [NSBundle bundleForClass:[SleipnirEars class]];
  NSString *box = [home pathForResource:@"sleipnir_ears" ofType:@"bundle"];
  if (box == nil) {
    box = [[NSBundle mainBundle] pathForResource:@"sleipnir_ears" ofType:@"bundle"];
  }
  NSBundle *bundle = box != nil ? [NSBundle bundleWithPath:box] : home;
  return [bundle pathForResource:name ofType:type];
}

// Loads the model once; it stays loaded. Returns what went wrong, or nil.
- (NSString *)loadModel {
  if (_spotter != NULL) return nil;
  NSString *encoder = [self fileNamed:@"odin_encoder" type:@"onnx"];
  NSString *decoder = [self fileNamed:@"odin_decoder" type:@"onnx"];
  NSString *joiner = [self fileNamed:@"odin_joiner" type:@"onnx"];
  NSString *tokens = [self fileNamed:@"odin_tokens" type:@"txt"];
  if (encoder == nil || decoder == nil || joiner == nil || tokens == nil) {
    return @"model files missing from the app";
  }
  SherpaOnnxKeywordSpotterConfig config;
  memset(&config, 0, sizeof(config));
  config.feat_config.sample_rate = 16000;
  config.feat_config.feature_dim = 80;
  config.model_config.transducer.encoder = encoder.UTF8String;
  config.model_config.transducer.decoder = decoder.UTF8String;
  config.model_config.transducer.joiner = joiner.UTF8String;
  config.model_config.tokens = tokens.UTF8String;
  config.model_config.num_threads = 1;
  config.model_config.provider = "cpu";
  config.max_active_paths = 4;
  config.num_trailing_blanks = 1;
  config.keywords_score = 1.0f;
  config.keywords_threshold = 0.1f;
  config.keywords_buf = kSFBNames;
  config.keywords_buf_size = (int32_t)strlen(kSFBNames);
  _spotter = SherpaOnnxCreateKeywordSpotter(&config);
  return _spotter == NULL ? @"the wake-word model did not load" : nil;
}

- (NSDictionary *)start {
  [self tearDown];
  NSString *bad = [self loadModel];
  if (bad != nil) return [self fail:@"model" why:bad];
  _stream = SherpaOnnxCreateKeywordStream(_spotter);
  if (_stream == NULL) return [self fail:@"model" why:@"no stream"];
  _run += 1;
  _dropped = 0;
  _level = 0;
  _gain = 1;
  _quiet = 0;
  _fed = 0;
  NSInteger run = _run;

  AVAudioSession *session = [AVAudioSession sharedInstance];
  NSError *error = nil;
  AVAudioSessionCategoryOptions options = AVAudioSessionCategoryOptionMixWithOthers |
                                          AVAudioSessionCategoryOptionDefaultToSpeaker |
                                          AVAudioSessionCategoryOptionAllowBluetoothA2DP;
  if (![session setCategory:AVAudioSessionCategoryPlayAndRecord
                       mode:AVAudioSessionModeDefault
                    options:options
                      error:&error]) {
    return [self fail:@"category" why:[self describe:error]];
  }
  error = nil;
  if (![session setActive:YES error:&error]) {
    return [self fail:@"activate" why:[self describe:error]];
  }

  AVAudioFormat *format = nil;
  @try {
    _engine = [[AVAudioEngine alloc] init];
    AVAudioInputNode *input = _engine.inputNode;
    format = [input outputFormatForBus:0];
    if (format == nil || format.sampleRate <= 0 || format.channelCount == 0) {
      return [self fail:@"input" why:@"the microphone gave no audio format"];
    }
    self.buffers = 0;
    self.waiting = 0;
    self.peak = 0;
    __weak SleipnirEars *weakSelf = self;
    // nil format: whatever the microphone really delivers, so it can never mismatch.
    [input installTapOnBus:0
                bufferSize:2048
                    format:nil
                     block:^(AVAudioPCMBuffer *buffer, AVAudioTime *when) {
                       SleipnirEars *me = weakSelf;
                       if (me == nil || buffer.floatChannelData == NULL) return;
                       me.buffers = me.buffers + 1;
                       if (buffer.frameLength == 0) return;
                       float *samples = buffer.floatChannelData[0];
                       float top = me.peak;
                       for (AVAudioFrameCount i = 0; i < buffer.frameLength; i += 16) {
                         float v = samples[i] < 0 ? -samples[i] : samples[i];
                         if (v > top) top = v;
                       }
                       me.peak = top;
                       NSData *copy = [NSData dataWithBytes:samples
                                                     length:buffer.frameLength * sizeof(float)];
                       [me take:copy rate:(int32_t)buffer.format.sampleRate run:run];
                     }];
    [_engine prepare];
    error = nil;
    if (![_engine startAndReturnError:&error]) {
      return [self fail:@"engine" why:[self describe:error]];
    }
  } @catch (NSException *e) {
    return [self fail:@"engine" why:[NSString stringWithFormat:@"%@ %@", e.name, e.reason]];
  }

  // A few seconds in, say whether sound is really arriving (never what was said).
  __weak SleipnirEars *weakSelf = self;
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(8 * NSEC_PER_SEC)), _queue, ^{
    SleipnirEars *me = weakSelf;
    if (me == nil || me->_run != run) return;
    [me send:@"alive"
        args:[NSString stringWithFormat:@"buffers %ld, loudest %.3f, dropped %ld",
                                        (long)me.buffers, me.peak, (long)me->_dropped]];
  });
  return @{
    @"ok" : @YES,
    @"step" : @"listening",
    @"why" : [NSString stringWithFormat:@"own model, %.0f Hz, %u ch", format.sampleRate,
                                        (unsigned)format.channelCount]
  };
}

// Sound from the microphone: hand it to the model on our own queue.
- (void)take:(NSData *)samples rate:(int32_t)rate run:(NSInteger)run {
  BOOL full = self.waiting > 60;  // the phone is far behind: skip some sound, don't pile up
  if (!full) self.waiting = self.waiting + 1;
  dispatch_async(_queue, ^{
    if (full) {
      self->_dropped += 1;
      return;
    }
    self.waiting = MAX(0, self.waiting - 1);
    if (self->_run != run || self->_stream == NULL || self->_spotter == NULL) return;
    // About 0.1 s of sound at a time. Tested on many voices in one endless recording: a steady
    // level, and a fresh stream after each quiet moment, is what keeps it catching her name.
    int32_t count = (int32_t)(samples.length / sizeof(float));
    NSMutableData *loud = [samples mutableCopy];
    float *v = (float *)loud.mutableBytes;
    float top = 0;
    for (int32_t i = 0; i < count; i++) {
      float a = v[i] < 0 ? -v[i] : v[i];
      if (a > top) top = a;
    }
    self->_level = top > self->_level ? top : self->_level * 0.985f;
    float want = self->_level > 0.02f ? 0.5f / self->_level : self->_gain;
    if (want > 8) want = 8;
    self->_gain = want < self->_gain ? want : self->_gain + 0.2f * (want - self->_gain);
    for (int32_t i = 0; i < count; i++) v[i] *= self->_gain;
    double seconds = rate > 0 ? (double)count / rate : 0;
    self->_fed += seconds;
    self->_quiet = top < 0.02f ? self->_quiet + seconds : 0;
    if (self->_quiet >= 0.8 && self->_fed >= 1.5) {
      const SherpaOnnxOnlineStream *fresh = SherpaOnnxCreateKeywordStream(self->_spotter);
      if (fresh != NULL) {
        SherpaOnnxDestroyOnlineStream(self->_stream);
        self->_stream = fresh;
      }
      self->_fed = 0;
      self->_quiet = 0;
    }
    SherpaOnnxOnlineStreamAcceptWaveform(self->_stream, rate, v, count);
    while (SherpaOnnxIsKeywordStreamReady(self->_spotter, self->_stream)) {
      SherpaOnnxDecodeKeywordStream(self->_spotter, self->_stream);
      const SherpaOnnxKeywordResult *found =
          SherpaOnnxGetKeywordResult(self->_spotter, self->_stream);
      BOOL heard = found != NULL && found->keyword != NULL && strlen(found->keyword) > 0;
      if (found != NULL) SherpaOnnxDestroyKeywordResult(found);
      if (heard) {
        SherpaOnnxResetKeywordStream(self->_spotter, self->_stream);
        [self send:@"text" args:@"Odin"];
      }
    }
  });
}

- (void)tearDown {
  _run += 1;
  if (_engine != nil) {
    @try {
      [_engine.inputNode removeTapOnBus:0];
      [_engine stop];
    } @catch (NSException *e) {
    }
    _engine = nil;
  }
  if (_stream != NULL) {
    SherpaOnnxDestroyOnlineStream(_stream);
    _stream = NULL;
  }
}

// Something took the microphone or changed it (call, headphones): let go and tell Dart,
// which starts again when it can.
- (void)lost:(NSString *)why {
  dispatch_async(_queue, ^{
    if (self->_engine == nil) return;
    [self tearDown];
    [self send:@"lost" args:why];
  });
}

- (void)engineChanged:(NSNotification *)note {
  id which = note.object;
  dispatch_async(_queue, ^{
    if (self->_engine == nil || which != self->_engine) return;
    [self tearDown];
    [self send:@"lost" args:@"microphone changed"];
  });
}

- (void)interrupted:(NSNotification *)note {
  NSNumber *type = note.userInfo[AVAudioSessionInterruptionTypeKey];
  if (type.unsignedIntegerValue == AVAudioSessionInterruptionTypeBegan) [self lost:@"interrupted"];
}

- (void)servicesReset:(NSNotification *)note {
  [self lost:@"audio services reset"];
}

@end
