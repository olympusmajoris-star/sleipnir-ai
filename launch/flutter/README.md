# Sleipnir approved startup animation — Flutter integration

This source is the owner's approved preset with a phone-motion-only horse reflection. The solid ring is untouched, and the horse appearance is baked using the same Studio material renderer. No remote asset loading and no timed reflection sweep.

## Apply to the existing FlutterFlow project

- Add `sleipnir_launch_motion.dart` as a Dart code file (or `lib/sleipnir_motion/sleipnir_launch_motion.dart` in the exported app).
- Add a compatible `sensors_plus` dependency if not already present. Version `6.1.2` exposes the required API and supports Flutter 3.19+, Dart 3.3+, Android compile SDK 34+ and AGP 8.3+. If the app already has a compatible newer version, retain that version.
- In `main.dart`, import the new code file and wrap the existing `MaterialApp.router` builder with `sleipnirLaunchBuilder(existingBuilder)`, or set `builder: sleipnirLaunchBuilder(null)` if there is no builder. Do not change the existing router, auth, app initialization, callbacks or theme.
- Optionally replace only the existing auth/loading splash widget with `const SleipnirLaunchStill()` if the old artwork remains visible afterward; keep the existing loading condition and route/auth logic.
- Set the native launch background to `#11161c`. For iOS add `NSMotionUsageDescription` with the explanation that device motion moves the launch reflection. No user location or motion data is transmitted.
- Run the existing project analysis and build; test physical phone tilt on Android/iOS before releasing. Missing sensors or denied permission leave a static light, not an automatic sweep.

The source is prepared for integration; a commit in this Studio repository is not a deployed FlutterFlow app or a Play Store release.
