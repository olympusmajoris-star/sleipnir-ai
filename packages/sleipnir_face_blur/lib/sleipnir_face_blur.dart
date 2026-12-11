import 'package:flutter/services.dart';

/// Pixelates every face in a local camera track before it is encoded and sent.
/// Pass the flutter_webrtc track id (LiveKit: `track.mediaStreamTrack.id`).
class SleipnirFaceBlur {
  static const MethodChannel _channel = MethodChannel('sleipnir_face_blur');

  /// True when the blur is running on that camera track.
  static Future<bool> attach(String trackId) async {
    if (trackId.isEmpty) return false;
    try {
      final ok = await _channel
          .invokeMethod<bool>('attach', <String, dynamic>{'trackId': trackId});
      return ok ?? false;
    } catch (_) {
      return false;
    }
  }

  static Future<void> detach(String trackId) async {
    if (trackId.isEmpty) return;
    try {
      await _channel
          .invokeMethod<void>('detach', <String, dynamic>{'trackId': trackId});
    } catch (_) {}
  }
}
