# Sleipnir Ragnarök homepage — candidate 2026-12-04

Status: **candidate only; do not install or roll out to testers until Danny approves.** The original HomePage authentication, startup/on-load actions, app state, existing store search, carts, transactions and checkout logic must remain intact. The designer's saved state has not been overwritten.

## Install in FlutterFlow (Opus / native integration)

1. Add custom widget `SleipnirRagnarokHome` from `flutter/sleipnir_ragnarok_home.dart`. It uses the same webview_flutter platform packages as the existing AsgardStudioSurface. Add dependencies only if missing; use mutually compatible versions.
2. Set width and height to the full available Sleipnir homepage area, respecting the device safe area as the existing app does. Do not insert another phone bezel. Replace only the existing visual home surface; preserve existing authentication/on-load behavior.
3. Add the Action parameter `onNavigate` with one String argument `target`. Connect the stable IDs below to the existing actual native project destinations. The visual runtime itself must never order, charge, authenticate, query private account records, or change app state. Do not invent route names: resolve the corresponding actual FlutterFlow pages/actions from the project.
4. The runtime is a pinned, read-only candidate snapshot, not the editable Studio. It starts from all 219 saved visual overrides plus real-time clock, enabled markers, and 1.55x nightly icon boost. It uses exactly the same renderer and artwork as the Studio, including all twelve bundled category icons.
5. **Asgard restriction:** the Asgard rock remains visible but never dispatches an Asgard route. Leave all Asgard-only tabs/destinations inaccessible in the tester build, including existing alternate entry points from other pages. Do not change owner Studio access. The native route guard must enforce this across the app, not solely in this custom widget. Raven can open only an existing Sleipnir messaging destination; it must not become an alternate Asgard entry. If that destination is not available separately, disable Raven for testers as well.

| target | Existing native destination |
| --- | --- |
| grocery | Grocery store listing |
| fastfood | Fast-food listing |
| restaurant | Restaurant listing |
| retail | Retail stores |
| convenience | Convenience stores |
| fastcasual | Fast-casual restaurant listing |
| pharmacy | Pharmacy stores |
| valhalla | Valhalla |
| picscan | Odin ID / existing photo identification |
| virtualshop | Live Shop |
| p2p | Existing person-to-person flow |
| talktoorder | Existing Talk to Order flow, if implemented; otherwise show unavailable (no accidental order) |
| birka | Birka marketplace |
| track | Order tracking |
| raven | Sleipnir-only messaging, if separate from Asgard |
| gaze | Existing Hamdils Gaze / global search |

Use the existing native flow for confirmation and checkout. Do not create an instant-order behavior from a generic tap. Do not change product records, stores, test accounts, or API credentials.

## Acceptance before release

- Run FlutterFlow validate/compile and a device-device test on Android/iOS, including safe areas and resume after navigation. No Dart SDK is present in the Studio workspace, so native compilation must be done in the actual FlutterFlow project.
- Verify the app's homepage matches approved Studio at day and night, twelve icon artworks always visible, automatic brightening, 24-hour solar path and offscreen direction/shadows, smooth gas transition, mutual moon shadows, and markers on all chunks/star/moons (8 appearances per object per hour; max steady visibility 2 seconds).
- Tap all category/dock/search controls, verifying actual native destinations with no wrong page or duplicate writes. Confirm blocked Asgard routes cannot open, even through back stack, deep links or navigation from other app surfaces. Confirm no unintended ordering/payment.
- Keep the tester release paused. Do not increment version code, upload an AAB, publish to Google Play, or enable an app channel until Danny approves the native build.
