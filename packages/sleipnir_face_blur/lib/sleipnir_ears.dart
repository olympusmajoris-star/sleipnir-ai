import 'dart:io' show Platform;

import 'package:flutter/services.dart';

/// What the iPhone listener answered: [ok], the [step] it reached, and [why].
class EarsAnswer {
  const EarsAnswer(this.ok, this.step, this.why);
  final bool ok;
  final String step;
  final String why;
}

/// Listens on iPhone, on the phone itself, for a few names. iPhone only.
class SleipnirEars {
  SleipnirEars._();

  static const MethodChannel _channel = MethodChannel('sleipnir_ears');

  /// Everything recognized so far in this stretch, best guesses joined by " | ".
  static void Function(String text)? onText;

  /// The microphone was taken away; call [start] again later.
  static void Function(String why)? onLost;

  /// Progress and errors, for logs. Never contains what was said.
  static void Function(String what)? onNote;

  static EarsAnswer _answer(dynamic r) {
    if (r is! Map) return const EarsAnswer(false, 'channel', 'no answer');
    return EarsAnswer(
        r['ok'] == true, '${r['step'] ?? ''}', '${r['why'] ?? ''}');
  }

  static Future<EarsAnswer> ask() async {
    if (!Platform.isIOS) return const EarsAnswer(false, 'ask', 'not an iPhone');
    _channel.setMethodCallHandler((call) async {
      final a = '${call.arguments ?? ''}';
      switch (call.method) {
        case 'text':
          onText?.call(a);
          break;
        case 'lost':
          onLost?.call(a);
          break;
        case 'alive':
          onNote?.call('alive: $a');
          break;
        case 'trouble':
          onNote?.call('trouble: $a');
          break;
      }
      return null;
    });
    return _answer(await _channel.invokeMethod<dynamic>('ask'));
  }

  static Future<EarsAnswer> start(List<String> names) async => _answer(
      await _channel.invokeMethod<dynamic>(
          'start', <String, dynamic>{'names': names}));

  static Future<void> stop() async {
    await _channel.invokeMethod<dynamic>('stop');
  }
}
