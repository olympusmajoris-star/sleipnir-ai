package com.sleipnir.faceblur;

import android.util.Log;

import androidx.annotation.NonNull;

import io.flutter.embedding.engine.plugins.FlutterPlugin;
import io.flutter.plugin.common.MethodCall;
import io.flutter.plugin.common.MethodChannel;

import java.lang.reflect.InvocationHandler;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;

import org.webrtc.VideoFrame;

/**
 * Hooks a pixelating face blur into flutter_webrtc's local camera track, so every
 * frame is blurred before it is encoded and sent. flutter_webrtc is reached by
 * reflection, so this builds against any flutter_webrtc version that has the
 * ExternalVideoFrameProcessing hook (Nov 2024 and later).
 */
public class SleipnirFaceBlurPlugin implements FlutterPlugin, MethodChannel.MethodCallHandler {
  private static final String TAG = "SleipnirFaceBlur";
  private static final String PLUGIN = "com.cloudwebrtc.webrtc.FlutterWebRTCPlugin";
  private static final String TRACK = "com.cloudwebrtc.webrtc.video.LocalVideoTrack";
  private static final String HOOK = "com.cloudwebrtc.webrtc.video.LocalVideoTrack$ExternalVideoFrameProcessing";

  private MethodChannel channel;
  private final Map<String, Attached> attached = new HashMap<>();

  private static final class Attached {
    final Object track;
    final Object hook;
    final FaceBlurProcessor processor;

    Attached(Object track, Object hook, FaceBlurProcessor processor) {
      this.track = track;
      this.hook = hook;
      this.processor = processor;
    }
  }

  @Override
  public void onAttachedToEngine(@NonNull FlutterPluginBinding binding) {
    channel = new MethodChannel(binding.getBinaryMessenger(), "sleipnir_face_blur");
    channel.setMethodCallHandler(this);
  }

  @Override
  public void onDetachedFromEngine(@NonNull FlutterPluginBinding binding) {
    if (channel != null) channel.setMethodCallHandler(null);
    channel = null;
    ArrayList<String> ids;
    synchronized (attached) {
      ids = new ArrayList<>(attached.keySet());
    }
    for (String id : ids) detach(id);
  }

  @Override
  public void onMethodCall(@NonNull MethodCall call, @NonNull MethodChannel.Result result) {
    String trackId = call.argument("trackId");
    if (trackId == null) trackId = "";
    switch (call.method) {
      case "attach":
        result.success(attach(trackId));
        break;
      case "detach":
        detach(trackId);
        result.success(true);
        break;
      default:
        result.notImplemented();
    }
  }

  private boolean attach(String trackId) {
    if (trackId.isEmpty()) return false;
    synchronized (attached) {
      if (attached.containsKey(trackId)) return true;
    }
    try {
      Class<?> pluginCls = Class.forName(PLUGIN);
      Object plugin = pluginCls.getField("sharedSingleton").get(null);
      if (plugin == null) return false;
      Object track = pluginCls.getMethod("getLocalTrack", String.class).invoke(plugin, trackId);
      Class<?> trackCls = Class.forName(TRACK);
      if (track == null || !trackCls.isInstance(track)) return false;
      Class<?> hookCls = Class.forName(HOOK);
      final FaceBlurProcessor processor = new FaceBlurProcessor(trackReleasesFrames());
      Object hook = Proxy.newProxyInstance(hookCls.getClassLoader(), new Class<?>[] {hookCls},
          new InvocationHandler() {
            @Override
            public Object invoke(Object proxy, Method method, Object[] args) {
              String name = method.getName();
              if ("onFrame".equals(name) && args != null && args.length == 1) {
                return processor.onFrame((VideoFrame) args[0]);
              }
              if ("hashCode".equals(name)) return System.identityHashCode(proxy);
              if ("equals".equals(name)) return args != null && args.length == 1 && proxy == args[0];
              if ("toString".equals(name)) return "SleipnirFaceBlur";
              return null;
            }
          });
      trackCls.getMethod("addProcessor", hookCls).invoke(track, hook);
      synchronized (attached) {
        attached.put(trackId, new Attached(track, hook, processor));
      }
      return true;
    } catch (Throwable t) {
      Log.w(TAG, "Face blur could not attach: " + t);
      return false;
    }
  }

  private void detach(String trackId) {
    Attached a;
    synchronized (attached) {
      a = attached.remove(trackId);
    }
    if (a == null) return;
    try {
      Class<?> hookCls = Class.forName(HOOK);
      Class.forName(TRACK).getMethod("removeProcessor", hookCls).invoke(a.track, a.hook);
    } catch (Throwable t) {
      Log.w(TAG, "Face blur could not detach: " + t);
    }
    a.processor.close();
  }

  // flutter_webrtc 1.6.3+ releases a frame a processor returns; older versions never did.
  // HighSpeedCamera2Capturer shipped in that same release, so it marks the new behaviour.
  private static boolean trackReleasesFrames() {
    try {
      Class.forName("org.webrtc.HighSpeedCamera2Capturer");
      return true;
    } catch (Throwable t) {
      return false;
    }
  }
}
