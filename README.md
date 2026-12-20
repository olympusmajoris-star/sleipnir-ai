# vosk_flutter_service (Sleipnir build)

Copy of vosk_flutter_service 0.1.1 (Apache 2.0, https://github.com/dhia-bechattaoui/vosk-flutter-service, commit 08e2d89) used by Sleipnir's "Odin" wake word.

Changes from 0.1.1:
- pubspec: web plugin fileName fixed to `src/vosk_flutter_web.dart` (0.1.1 points at `lib/lib/src/...`, which breaks every web build, including FlutterFlow's).
- pubspec: only android, ios and web are declared (Sleipnir builds no desktop apps).
- android: consumer ProGuard rules so release builds keep JNA.
- ios/Frameworks (the 170 MB Vosk binaries) are left out for now: iOS builds need them added back first.
- lib/src/stubs/ffi_stub.dart: the web stub's `external` members replaced with throwing bodies (dart2js rejects non-JS `external`), so web builds compile.
