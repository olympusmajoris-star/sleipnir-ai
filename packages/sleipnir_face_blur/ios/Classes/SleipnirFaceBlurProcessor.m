#import "SleipnirFaceBlurProcessor.h"
#import <CoreImage/CoreImage.h>
#import <CoreVideo/CoreVideo.h>
#import <QuartzCore/QuartzCore.h>
#import <Vision/Vision.h>
#import <os/lock.h>

static const CFTimeInterval kSFBDetectEvery = 0.12;
static const CFTimeInterval kSFBKeepBoxes = 0.7;

// The frame rotation is the clockwise turn that makes the camera buffer upright.
static CGImagePropertyOrientation SFBOrientation(RTCVideoRotation r) {
  switch (r) {
    case RTCVideoRotation_90: return kCGImagePropertyOrientationRight;
    case RTCVideoRotation_180: return kCGImagePropertyOrientationDown;
    case RTCVideoRotation_270: return kCGImagePropertyOrientationLeft;
    default: return kCGImagePropertyOrientationUp;
  }
}

// Point in the upright picture (0..1, top-left origin) -> point in the camera buffer (0..1, top-left).
static CGPoint SFBToBuffer(CGFloat u, CGFloat v, RTCVideoRotation r) {
  switch (r) {
    case RTCVideoRotation_90: return CGPointMake(v, 1.0 - u);
    case RTCVideoRotation_180: return CGPointMake(1.0 - u, 1.0 - v);
    case RTCVideoRotation_270: return CGPointMake(1.0 - v, u);
    default: return CGPointMake(u, v);
  }
}

@implementation SleipnirFaceBlurProcessor {
  CIContext *_context;
  dispatch_queue_t _queue;
  os_unfair_lock _lock;
  NSArray<NSValue *> *_faces;  // normalized buffer rects, top-left origin
  CFTimeInterval _facesAt;
  CFTimeInterval _lastDetect;
  BOOL _busy;
  CVPixelBufferPoolRef _pool;
  size_t _poolWidth;
  size_t _poolHeight;
  OSType _poolFormat;
}

- (instancetype)init {
  self = [super init];
  if (self) {
    _context = [CIContext contextWithOptions:nil];
    _queue = dispatch_queue_create("sleipnir.faceblur.detect", DISPATCH_QUEUE_SERIAL);
    _lock = OS_UNFAIR_LOCK_INIT;
    _faces = @[];
    _facesAt = 0;
    _lastDetect = 0;
    _busy = NO;
    _pool = NULL;
  }
  return self;
}

- (void)dealloc {
  if (_pool != NULL) CVPixelBufferPoolRelease(_pool);
}

- (RTC_OBJC_TYPE(RTCVideoFrame) *)onFrame:(RTC_OBJC_TYPE(RTCVideoFrame) *)frame {
  id<RTC_OBJC_TYPE(RTCVideoFrameBuffer)> buffer = frame.buffer;
  if (![buffer isKindOfClass:[RTC_OBJC_TYPE(RTCCVPixelBuffer) class]]) return frame;
  CVPixelBufferRef pixels = ((RTC_OBJC_TYPE(RTCCVPixelBuffer) *)buffer).pixelBuffer;
  if (pixels == NULL) return frame;
  RTCVideoRotation rotation = frame.rotation;
  CFTimeInterval now = CACurrentMediaTime();
  BOOL detect = NO;
  NSArray<NSValue *> *boxes = nil;
  os_unfair_lock_lock(&_lock);
  if (!_busy && now - _lastDetect >= kSFBDetectEvery) {
    _busy = YES;
    _lastDetect = now;
    detect = YES;
  }
  if (now - _facesAt <= kSFBKeepBoxes) boxes = _faces;
  os_unfair_lock_unlock(&_lock);

  if (detect) {
    CVPixelBufferRetain(pixels);
    dispatch_async(_queue, ^{
      [self detectIn:pixels rotation:rotation];
      CVPixelBufferRelease(pixels);
    });
  }
  if (boxes.count == 0) return frame;
  CVPixelBufferRef out = [self blur:pixels boxes:boxes];
  if (out == NULL) return frame;
  RTC_OBJC_TYPE(RTCCVPixelBuffer) *outBuffer =
      [[RTC_OBJC_TYPE(RTCCVPixelBuffer) alloc] initWithPixelBuffer:out];
  CVPixelBufferRelease(out);
  return [[RTC_OBJC_TYPE(RTCVideoFrame) alloc] initWithBuffer:outBuffer
                                                     rotation:rotation
                                                  timeStampNs:frame.timeStampNs];
}

- (void)detectIn:(CVPixelBufferRef)pixels rotation:(RTCVideoRotation)rotation {
  NSMutableArray<NSValue *> *found = [NSMutableArray new];
  @try {
    VNDetectFaceRectanglesRequest *request = [[VNDetectFaceRectanglesRequest alloc] init];
    VNImageRequestHandler *handler =
        [[VNImageRequestHandler alloc] initWithCVPixelBuffer:pixels
                                                 orientation:SFBOrientation(rotation)
                                                     options:@{}];
    NSError *error = nil;
    if ([handler performRequests:@[ request ] error:&error] && error == nil) {
      for (VNFaceObservation *face in request.results) {
        CGRect b = face.boundingBox;  // upright, normalized, bottom-left origin
        CGFloat u0 = b.origin.x;
        CGFloat u1 = b.origin.x + b.size.width;
        CGFloat v0 = 1.0 - (b.origin.y + b.size.height);
        CGFloat v1 = 1.0 - b.origin.y;
        CGPoint a = SFBToBuffer(u0, v0, rotation);
        CGPoint c = SFBToBuffer(u1, v1, rotation);
        CGRect r = CGRectMake(MIN(a.x, c.x), MIN(a.y, c.y), fabs(c.x - a.x), fabs(c.y - a.y));
        [found addObject:[NSValue valueWithCGRect:r]];
      }
    }
  } @catch (NSException *e) {
  }
  os_unfair_lock_lock(&_lock);
  // No face this time: keep the last boxes until they expire, so a missed frame does not flash a face.
  if (found.count > 0) {
    _faces = found;
    _facesAt = CACurrentMediaTime();
  }
  _busy = NO;
  os_unfair_lock_unlock(&_lock);
}

- (CVPixelBufferRef)blur:(CVPixelBufferRef)pixels boxes:(NSArray<NSValue *> *)boxes CF_RETURNS_RETAINED {
  size_t width = CVPixelBufferGetWidth(pixels);
  size_t height = CVPixelBufferGetHeight(pixels);
  OSType format = CVPixelBufferGetPixelFormatType(pixels);
  if (_pool == NULL || _poolWidth != width || _poolHeight != height || _poolFormat != format) {
    if (_pool != NULL) {
      CVPixelBufferPoolRelease(_pool);
      _pool = NULL;
    }
    NSDictionary *attrs = @{
      (id)kCVPixelBufferPixelFormatTypeKey : @(format),
      (id)kCVPixelBufferWidthKey : @(width),
      (id)kCVPixelBufferHeightKey : @(height),
      (id)kCVPixelBufferIOSurfacePropertiesKey : @{}
    };
    if (CVPixelBufferPoolCreate(kCFAllocatorDefault, NULL, (__bridge CFDictionaryRef)attrs, &_pool) !=
            kCVReturnSuccess ||
        _pool == NULL) {
      _pool = NULL;
      return NULL;
    }
    _poolWidth = width;
    _poolHeight = height;
    _poolFormat = format;
  }
  CVPixelBufferRef out = NULL;
  if (CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault, _pool, &out) != kCVReturnSuccess ||
      out == NULL) {
    return NULL;
  }
  CIImage *image = [CIImage imageWithCVPixelBuffer:pixels];
  CIImage *result = image;
  CGFloat W = (CGFloat)width;
  CGFloat H = (CGFloat)height;
  for (NSValue *value in boxes) {
    CGRect n = value.CGRectValue;
    CGFloat gx = n.size.width * 0.4;
    CGFloat gy = n.size.height * 0.4;
    CGRect grown = CGRectMake(n.origin.x - gx, n.origin.y - gy, n.size.width + 2 * gx, n.size.height + 2 * gy);
    // Core Image puts the origin at the bottom-left.
    CGRect area = CGRectMake(grown.origin.x * W, H - (grown.origin.y + grown.size.height) * H,
                             grown.size.width * W, grown.size.height * H);
    area = CGRectIntersection(area, image.extent);
    if (CGRectIsNull(area) || CGRectIsEmpty(area)) continue;
    CGFloat scale = MAX(12.0, MAX(area.size.width, area.size.height) / 7.0);
    CIFilter *pixellate = [CIFilter filterWithName:@"CIPixellate"];
    if (pixellate == nil) continue;
    [pixellate setValue:[image imageByClampingToExtent] forKey:kCIInputImageKey];
    [pixellate setValue:@(scale) forKey:kCIInputScaleKey];
    [pixellate setValue:[CIVector vectorWithX:area.origin.x Y:area.origin.y] forKey:kCIInputCenterKey];
    CIImage *blocks = [pixellate.outputImage imageByCroppingToRect:area];
    if (blocks != nil) result = [blocks imageByCompositingOverImage:result];
  }
  [_context render:result toCVPixelBuffer:out bounds:image.extent colorSpace:nil];
  return out;
}

@end
