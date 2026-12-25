#import <CoreVideo/CoreVideo.h>
#import <Foundation/Foundation.h>

// The WebRTC types this plugin touches, described here instead of importing WebRTC.
// flutter_webrtc already brings WebRTC into the app; linking it a second time from this pod
// makes the iOS archive fail ("Multiple commands produce ... WebRTC.framework").
@protocol SFBVideoFrame <NSObject>
@property(nonatomic, readonly) id buffer;
@property(nonatomic, readonly) NSInteger rotation;  // 0, 90, 180 or 270
@property(nonatomic, readonly) int64_t timeStampNs;
- (instancetype)initWithBuffer:(id)frameBuffer
                      rotation:(NSInteger)rotation
                   timeStampNs:(int64_t)timeStampNs;
@end

@protocol SFBPixelBuffer <NSObject>
@property(nonatomic, readonly) CVPixelBufferRef pixelBuffer;
- (instancetype)initWithPixelBuffer:(CVPixelBufferRef)pixelBuffer;
@end

// Plugged into flutter_webrtc's VideoProcessingAdapter, which calls onFrame: for every camera frame.
@interface SleipnirFaceBlurProcessor : NSObject
- (id)onFrame:(id)frame;
@end
