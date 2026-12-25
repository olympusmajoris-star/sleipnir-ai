#import <Flutter/Flutter.h>
#import <Foundation/Foundation.h>

// Listens for Odin's name on iPhone with Apple's on-device speech recognition.
@interface SleipnirEars : NSObject
- (instancetype)initWithChannel:(FlutterMethodChannel *)channel;
- (void)handleMethodCall:(FlutterMethodCall *)call result:(FlutterResult)result;
@end
