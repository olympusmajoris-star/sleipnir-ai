#import "SleipnirFaceBlurPlugin.h"
#import "SleipnirEars.h"
#import "SleipnirFaceBlurProcessor.h"
#import <objc/message.h>

// flutter_webrtc is reached through the Objective-C runtime, so no flutter_webrtc header is needed.
@implementation SleipnirFaceBlurPlugin {
  NSMutableDictionary<NSString *, NSArray *> *_attached;
}

+ (void)registerWithRegistrar:(NSObject<FlutterPluginRegistrar> *)registrar {
  FlutterMethodChannel *channel =
      [FlutterMethodChannel methodChannelWithName:@"sleipnir_face_blur"
                                  binaryMessenger:[registrar messenger]];
  SleipnirFaceBlurPlugin *instance = [[SleipnirFaceBlurPlugin alloc] init];
  [registrar addMethodCallDelegate:instance channel:channel];

  // Odin's name listener, on its own channel.
  FlutterMethodChannel *earsChannel =
      [FlutterMethodChannel methodChannelWithName:@"sleipnir_ears"
                                  binaryMessenger:[registrar messenger]];
  SleipnirEars *ears = [[SleipnirEars alloc] initWithChannel:earsChannel];
  [earsChannel setMethodCallHandler:^(FlutterMethodCall *call, FlutterResult result) {
    [ears handleMethodCall:call result:result];
  }];
}

- (instancetype)init {
  self = [super init];
  if (self) {
    _attached = [NSMutableDictionary new];
  }
  return self;
}

- (id)localTrack:(NSString *)trackId {
  Class cls = NSClassFromString(@"FlutterWebRTCPlugin");
  SEL shared = NSSelectorFromString(@"sharedSingleton");
  if (cls == nil || ![cls respondsToSelector:shared]) return nil;
  id plugin = ((id(*)(id, SEL))objc_msgSend)(cls, shared);
  if (plugin == nil) return nil;
  id tracks = nil;
  @try {
    tracks = [plugin valueForKey:@"localTracks"];
  } @catch (NSException *e) {
    return nil;
  }
  if (![tracks isKindOfClass:[NSDictionary class]]) return nil;
  return [(NSDictionary *)tracks objectForKey:trackId];
}

- (void)handleMethodCall:(FlutterMethodCall *)call result:(FlutterResult)result {
  NSDictionary *args = [call.arguments isKindOfClass:[NSDictionary class]] ? call.arguments : @{};
  id rawId = args[@"trackId"];
  NSString *trackId = [rawId isKindOfClass:[NSString class]] ? rawId : @"";
  if ([@"attach" isEqualToString:call.method]) {
    if (trackId.length == 0) { result(@NO); return; }
    if (_attached[trackId] != nil) { result(@YES); return; }
    id track = [self localTrack:trackId];
    SEL add = NSSelectorFromString(@"addProcessing:");
    if (track == nil || ![track respondsToSelector:add]) { result(@NO); return; }
    SleipnirFaceBlurProcessor *processor = [[SleipnirFaceBlurProcessor alloc] init];
    ((void (*)(id, SEL, id))objc_msgSend)(track, add, processor);
    _attached[trackId] = @[ track, processor ];
    result(@YES);
  } else if ([@"detach" isEqualToString:call.method]) {
    NSArray *pair = _attached[trackId];
    if (pair != nil) {
      [_attached removeObjectForKey:trackId];
      SEL remove = NSSelectorFromString(@"removeProcessing:");
      if ([pair[0] respondsToSelector:remove]) {
        ((void (*)(id, SEL, id))objc_msgSend)(pair[0], remove, pair[1]);
      }
    }
    result(@YES);
  } else {
    result(FlutterMethodNotImplemented);
  }
}

@end
