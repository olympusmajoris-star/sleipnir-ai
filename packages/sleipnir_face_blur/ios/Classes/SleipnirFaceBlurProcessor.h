#import <Foundation/Foundation.h>
#import <WebRTC/WebRTC.h>

// Plugged into flutter_webrtc's VideoProcessingAdapter, which calls onFrame: for every camera frame.
@interface SleipnirFaceBlurProcessor : NSObject
- (RTC_OBJC_TYPE(RTCVideoFrame) *)onFrame:(RTC_OBJC_TYPE(RTCVideoFrame) *)frame;
@end
