package com.sleipnir.faceblur;

import android.graphics.Rect;
import android.os.SystemClock;

import com.google.android.gms.tasks.OnCompleteListener;
import com.google.android.gms.tasks.OnSuccessListener;
import com.google.android.gms.tasks.Task;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.face.Face;
import com.google.mlkit.vision.face.FaceDetection;
import com.google.mlkit.vision.face.FaceDetector;
import com.google.mlkit.vision.face.FaceDetectorOptions;

import java.nio.ByteBuffer;
import java.util.Arrays;
import java.util.List;

import org.webrtc.JavaI420Buffer;
import org.webrtc.VideoFrame;

/**
 * Finds faces about 8 times a second on a small grey copy of the frame (ML Kit, on the
 * phone, free) and pixelates those areas in every frame until fresher boxes arrive.
 */
final class FaceBlurProcessor {
  private static final long DETECT_EVERY_MS = 120;
  private static final long KEEP_BOXES_MS = 700;
  private static final int DETECT_MAX_SIDE = 640;

  private final boolean trackReleases;
  private final FaceDetector detector;
  private final Object lock = new Object();
  private int[][] faces = new int[0][];
  private long facesAt = 0;
  private long lastDetect = 0;
  private boolean busy = false;
  private VideoFrame lastOut;
  private volatile boolean closed = false;

  FaceBlurProcessor(boolean trackReleases) {
    this.trackReleases = trackReleases;
    FaceDetectorOptions options = new FaceDetectorOptions.Builder()
        .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_FAST)
        .setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_NONE)
        .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_NONE)
        .setContourMode(FaceDetectorOptions.CONTOUR_MODE_NONE)
        .setMinFaceSize(0.05f)
        .build();
    detector = FaceDetection.getClient(options);
  }

  void close() {
    closed = true;
    try {
      detector.close();
    } catch (Throwable ignored) {
    }
  }

  /** Called on the camera thread for every frame. */
  VideoFrame onFrame(VideoFrame frame) {
    if (!trackReleases && lastOut != null) {
      lastOut.release();
      lastOut = null;
    }
    if (closed) return frame;
    long now = SystemClock.elapsedRealtime();
    boolean detect;
    int[][] boxes;
    synchronized (lock) {
      detect = !busy && now - lastDetect >= DETECT_EVERY_MS;
      if (detect) {
        busy = true;
        lastDetect = now;
      }
      boxes = now - facesAt <= KEEP_BOXES_MS ? faces : null;
    }
    boolean blur = boxes != null && boxes.length > 0;
    if (!detect && !blur) return frame;

    VideoFrame.I420Buffer src = null;
    try {
      src = frame.getBuffer().toI420();
      if (src == null) {
        if (detect) idle();
        return frame;
      }
      if (detect) submit(src, frame.getRotation());
      if (!blur) return frame;
      VideoFrame out = new VideoFrame(blurred(src, boxes), frame.getRotation(), frame.getTimestampNs());
      if (!trackReleases) lastOut = out;
      return out;
    } catch (Throwable t) {
      return frame;
    } finally {
      if (src != null) src.release();
    }
  }

  private void idle() {
    synchronized (lock) {
      busy = false;
    }
  }

  // Copies a downscaled grey picture (the frame is released right after) and detects off-thread.
  private void submit(VideoFrame.I420Buffer src, int rotation) {
    try {
      int w = src.getWidth();
      int h = src.getHeight();
      int step = Math.max(1, (Math.max(w, h) + DETECT_MAX_SIDE - 1) / DETECT_MAX_SIDE);
      final int dw = (w / step) & ~1;
      final int dh = (h / step) & ~1;
      if (dw < 32 || dh < 32) {
        idle();
        return;
      }
      byte[] nv21 = new byte[dw * dh * 3 / 2];
      ByteBuffer y = src.getDataY();
      int strideY = src.getStrideY();
      for (int r = 0; r < dh; r++) {
        int row = r * step * strideY;
        int o = r * dw;
        for (int c = 0; c < dw; c++) nv21[o + c] = y.get(row + c * step);
      }
      Arrays.fill(nv21, dw * dh, nv21.length, (byte) 128);
      final int fstep = step;
      final int frot = rotation;
      InputImage image = InputImage.fromByteArray(nv21, dw, dh, rotation, InputImage.IMAGE_FORMAT_NV21);
      Task<List<Face>> task = detector.process(image);
      task.addOnSuccessListener(new OnSuccessListener<List<Face>>() {
        @Override
        public void onSuccess(List<Face> list) {
          onFaces(list, dw, dh, fstep, frot);
        }
      });
      task.addOnCompleteListener(new OnCompleteListener<List<Face>>() {
        @Override
        public void onComplete(Task<List<Face>> t) {
          idle();
        }
      });
    } catch (Throwable t) {
      idle();
    }
  }

  private void onFaces(List<Face> list, int dw, int dh, int step, int rotation) {
    // No face this time: keep the last boxes until they expire, so a missed frame does not flash a face.
    if (list == null || list.isEmpty()) return;
    int[][] out = new int[list.size()][];
    int i = 0;
    for (Face f : list) {
      Rect b = f.getBoundingBox();
      int[] p0 = toBuffer(b.left, b.top, dw, dh, rotation);
      int[] p1 = toBuffer(b.right, b.bottom, dw, dh, rotation);
      out[i++] = new int[] {
          Math.min(p0[0], p1[0]) * step, Math.min(p0[1], p1[1]) * step,
          Math.max(p0[0], p1[0]) * step, Math.max(p0[1], p1[1]) * step};
    }
    synchronized (lock) {
      faces = out;
      facesAt = SystemClock.elapsedRealtime();
    }
  }

  // ML Kit answers in the upright picture; turn a point back into the camera buffer's layout.
  // The frame rotation is the clockwise turn that makes the buffer upright.
  private static int[] toBuffer(int u, int v, int w, int h, int rotation) {
    switch (rotation) {
      case 90:
        return new int[] {v, h - u};
      case 180:
        return new int[] {w - u, h - v};
      case 270:
        return new int[] {w - v, u};
      default:
        return new int[] {u, v};
    }
  }

  private static VideoFrame.Buffer blurred(VideoFrame.I420Buffer src, int[][] boxes) {
    int w = src.getWidth();
    int h = src.getHeight();
    int cw = (w + 1) / 2;
    int ch = (h + 1) / 2;
    JavaI420Buffer out = JavaI420Buffer.allocate(w, h);
    copy(src.getDataY(), src.getStrideY(), out.getDataY(), out.getStrideY(), w, h);
    copy(src.getDataU(), src.getStrideU(), out.getDataU(), out.getStrideU(), cw, ch);
    copy(src.getDataV(), src.getStrideV(), out.getDataV(), out.getStrideV(), cw, ch);
    for (int[] b : boxes) {
      int bw = b[2] - b[0];
      int bh = b[3] - b[1];
      if (bw <= 0 || bh <= 0) continue;
      int gx = bw * 40 / 100;
      int gy = bh * 40 / 100;
      int l = clamp(b[0] - gx, 0, w);
      int r = clamp(b[2] + gx, 0, w);
      int t = clamp(b[1] - gy, 0, h);
      int bo = clamp(b[3] + gy, 0, h);
      if (r - l < 2 || bo - t < 2) continue;
      int block = Math.max(12, Math.max(r - l, bo - t) / 7) & ~1;
      pixelate(out.getDataY(), out.getStrideY(), l, t, r, bo, block);
      int cl = l / 2;
      int ct = t / 2;
      int cr = Math.min(cw, (r + 1) / 2);
      int cb = Math.min(ch, (bo + 1) / 2);
      pixelate(out.getDataU(), out.getStrideU(), cl, ct, cr, cb, block / 2);
      pixelate(out.getDataV(), out.getStrideV(), cl, ct, cr, cb, block / 2);
    }
    return out;
  }

  private static void pixelate(ByteBuffer p, int stride, int l, int t, int r, int b, int block) {
    if (block < 1) block = 1;
    for (int by = t; by < b; by += block) {
      int ey = Math.min(b, by + block);
      for (int bx = l; bx < r; bx += block) {
        int ex = Math.min(r, bx + block);
        byte v = p.get(((by + ey) / 2) * stride + (bx + ex) / 2);
        for (int yy = by; yy < ey; yy++) {
          int row = yy * stride;
          for (int xx = bx; xx < ex; xx++) p.put(row + xx, v);
        }
      }
    }
  }

  private static void copy(ByteBuffer s, int ss, ByteBuffer d, int ds, int w, int h) {
    for (int r = 0; r < h; r++) {
      ByteBuffer from = s.duplicate();
      from.limit(r * ss + w);
      from.position(r * ss);
      ByteBuffer to = d.duplicate();
      to.position(r * ds);
      to.put(from);
    }
  }

  private static int clamp(int v, int lo, int hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }
}
