#import <Flutter/Flutter.h>
#import <Foundation/Foundation.h>

// Listens for Odin's name on iPhone with a small model inside the app.
@interface SleipnirEars : NSObject
- (instancetype)initWithChannel:(FlutterMethodChannel *)channel;
- (void)handleMethodCall:(FlutterMethodCall *)call result:(FlutterResult)result;
@end
