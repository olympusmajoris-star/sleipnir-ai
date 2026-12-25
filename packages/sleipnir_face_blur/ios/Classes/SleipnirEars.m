#import "SleipnirEars.h"
#import <AVFoundation/AVFoundation.h>
#import <Speech/Speech.h>

// One audio engine keeps running; only the recognition task is renewed, so the audio
// session is never switched off and other sound in the app is left alone.
// Everything is recognized on the phone. All state below is used on _queue only,
// except `request`, which the audio thread reads.
@interface SleipnirEars ()
@property(atomic, strong) SFSpeechAudioBufferRecognitionRequest *request;
@property(atomic, assign) NSInteger buffers;
@property(atomic, assign) float peak;
@end

@implementation SleipnirEars {
  FlutterMethodChannel *_channel;
  dispatch_queue_t _queue;
  AVAudioEngine *_engine;
  SFSpeechRecognizer *_recognizer;
  SFSpeechRecognitionTask *_task;
  NSArray<NSString *> *_names;
  NSInteger _run;       // changes on every start and stop
  NSInteger _taskId;    // changes on every new recognition task
  NSInteger _quickEnds;
  NSDate *_taskStarted;
  NSInteger _texts;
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
    NSDictionary *args = [call.arguments isKindOfClass:[NSDictionary class]] ? call.arguments : @{};
    NSArray *names = [args[@"names"] isKindOfClass:[NSArray class]] ? args[@"names"] : @[];
    dispatch_async(_queue, ^{
      NSDictionary *answer = [self startWithNames:names];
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

// Speech permission first, then the microphone.
- (void)ask:(FlutterResult)result {
  [SFSpeechRecognizer requestAuthorization:^(SFSpeechRecognizerAuthorizationStatus status) {
    if (status != SFSpeechRecognizerAuthorizationStatusAuthorized) {
      NSString *why = [NSString stringWithFormat:@"speech permission %ld", (long)status];
      dispatch_async(dispatch_get_main_queue(), ^{ result(@{@"ok" : @NO, @"why" : why}); });
      return;
    }
    [[AVAudioSession sharedInstance] requestRecordPermission:^(BOOL granted) {
      dispatch_async(dispatch_get_main_queue(), ^{
        result(@{@"ok" : @(granted), @"why" : granted ? @"" : @"microphone permission refused"});
      });
    }];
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

- (NSDictionary *)startWithNames:(NSArray *)names {
  [self tearDown];
  _names = names;
  _recognizer = [[SFSpeechRecognizer alloc]
      initWithLocale:[NSLocale localeWithLocaleIdentifier:@"en-US"]];
  if (_recognizer == nil) return [self fail:@"recognizer" why:@"no English recognizer"];
  if (!_recognizer.supportsOnDeviceRecognition) {
    return [self fail:@"ondevice" why:@"on-device speech not supported or not downloaded"];
  }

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
    self.peak = 0;
    __weak SleipnirEars *weakSelf = self;
    // nil format: whatever the microphone really delivers, so it can never mismatch.
    [input installTapOnBus:0
                bufferSize:2048
                    format:nil
                     block:^(AVAudioPCMBuffer *buffer, AVAudioTime *when) {
                       SleipnirEars *me = weakSelf;
                       if (me == nil) return;
                       [me.request appendAudioPCMBuffer:buffer];
                       me.buffers = me.buffers + 1;
                       if (buffer.floatChannelData != NULL) {
                         float top = me.peak;
                         float *samples = buffer.floatChannelData[0];
                         for (AVAudioFrameCount i = 0; i < buffer.frameLength; i += 16) {
                           float v = samples[i] < 0 ? -samples[i] : samples[i];
                           if (v > top) top = v;
                         }
                         me.peak = top;
                       }
                     }];
    [_engine prepare];
    error = nil;
    if (![_engine startAndReturnError:&error]) {
      return [self fail:@"engine" why:[self describe:error]];
    }
  } @catch (NSException *e) {
    return [self fail:@"engine" why:[NSString stringWithFormat:@"%@ %@", e.name, e.reason]];
  }

  _run += 1;
  _quickEnds = 0;
  _texts = 0;
  [self newTask];

  // A few seconds in, say whether sound is really arriving (never what was said).
  NSInteger run = _run;
  __weak SleipnirEars *weakSelf = self;
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(8 * NSEC_PER_SEC)), _queue, ^{
    SleipnirEars *me = weakSelf;
    if (me == nil || me->_run != run) return;
    [me send:@"alive"
        args:[NSString stringWithFormat:@"buffers %ld, loudest %.3f, results %ld",
                                        (long)me.buffers, me.peak, (long)me->_texts]];
  });
  return @{
    @"ok" : @YES,
    @"step" : @"listening",
    @"why" : [NSString stringWithFormat:@"%.0f Hz, %u ch, available %d", format.sampleRate,
                                        (unsigned)format.channelCount, _recognizer.isAvailable]
  };
}

- (void)newTask {
  [_task cancel];
  _task = nil;
  SFSpeechAudioBufferRecognitionRequest *request =
      [[SFSpeechAudioBufferRecognitionRequest alloc] init];
  request.shouldReportPartialResults = YES;
  request.requiresOnDeviceRecognition = YES;
  request.taskHint = SFSpeechRecognitionTaskHintDictation;
  request.contextualStrings = _names;
  _taskId += 1;
  _taskStarted = [NSDate date];
  NSInteger run = _run;
  NSInteger taskId = _taskId;
  __weak SleipnirEars *weakSelf = self;
  _task = [_recognizer
      recognitionTaskWithRequest:request
                   resultHandler:^(SFSpeechRecognitionResult *result, NSError *error) {
                     SleipnirEars *me = weakSelf;
                     if (me == nil) return;
                     NSString *text = nil;
                     if (result != nil) {
                       NSMutableArray<NSString *> *all = [NSMutableArray new];
                       for (SFTranscription *t in result.transcriptions) {
                         if (t.formattedString != nil) [all addObject:t.formattedString];
                       }
                       text = [all componentsJoinedByString:@" | "];
                     }
                     BOOL over = error != nil || result.isFinal;
                     NSString *why = error != nil ? [me describe:error] : nil;
                     NSInteger code = error != nil ? error.code : 0;
                     dispatch_async(me->_queue, ^{
                       if (me->_run != run || me->_taskId != taskId) return;
                       if (text.length > 0) {
                         me->_texts += 1;
                         [me send:@"text" args:text];
                       }
                       if (over) [me taskOver:why code:code];
                     });
                   }];
  self.request = request;

  // A fresh task now and then keeps the running text short.
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(240 * NSEC_PER_SEC)), _queue, ^{
    SleipnirEars *me = weakSelf;
    if (me == nil || me->_run != run || me->_taskId != taskId) return;
    [me newTask];
  });
}

// The phone closed the task (silence, or an error): open a new one, more slowly if it
// keeps closing right away. 1110 is only "no speech detected".
- (void)taskOver:(NSString *)why code:(NSInteger)code {
  self.request = nil;
  BOOL quick = [[NSDate date] timeIntervalSinceDate:_taskStarted] < 2;
  _quickEnds = quick ? _quickEnds + 1 : 0;
  if (why != nil && code != 1110) [self send:@"trouble" args:why];
  double wait = _quickEnds == 0 ? 0.1 : MIN(20.0, 0.5 * (double)(_quickEnds * _quickEnds));
  NSInteger run = _run;
  NSInteger taskId = _taskId;
  __weak SleipnirEars *weakSelf = self;
  dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(wait * NSEC_PER_SEC)), _queue, ^{
    SleipnirEars *me = weakSelf;
    if (me == nil || me->_run != run || me->_taskId != taskId) return;
    [me newTask];
  });
}

- (void)tearDown {
  _run += 1;
  _taskId += 1;
  SFSpeechAudioBufferRecognitionRequest *request = self.request;
  self.request = nil;
  [request endAudio];
  [_task cancel];
  _task = nil;
  if (_engine != nil) {
    @try {
      [_engine.inputNode removeTapOnBus:0];
      [_engine stop];
    } @catch (NSException *e) {
    }
    _engine = nil;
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
