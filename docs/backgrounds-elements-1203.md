# Backgrounds and complete element controls

The shared Studio element editor provides Backgrounds and Add element for a page or exact selected target. Backgrounds opens the owner's existing media catalog, live folder browser, upload controls, colors, and gradients. Theme categories are shortcuts; All assets and Browse folders retain access to material that has no category.

Added elements retain independent settings. Debris first asks for existing artwork, then exposes the particle engine's complete control schema. The supported particle controls include quantity (0–200), variants, size ranges, position/scatter, movement and speed ranges, rotation, depth, fades, looping, appearance, and push/flick behavior. Shapes are explicit choices; missing artwork is never replaced by an invented sprite.

Area 5 uses responsive control modules containing multiple related settings. For example, Speed groups minimum speed, maximum speed, and acceleration; Direction groups heading, variation, and downward pull. Knobs, sliders, exact-number fields, checkboxes, color pickers, and selectors retain their original nodes and save handlers. The number and size of panels follow the selected controls rather than a fixed nine-box layout. Existing page controls remain available.

## Symbols and attached artwork

The Symbols & artwork topic attaches reusable image designs or text/runes to an added element. Controls cover artwork selection, placement, relative size, rotation, flipping, opacity, blending, and flat, carved, or raised appearance. The decorative relief effects do not create a 3D mesh or engrave real geometry.

Symbols follow the parent element's transform and motion. For debris, each particle receives its own correctly scaled and rotated copy of the attached design. The renderer does not leave floating symbols behind while a source rock image is unavailable. Page-level images and text remain available for placing artwork freely.

This tool applies to shared added elements and backgrounds. Embedded details inside an image or video are not automatically separate selectable objects. Video object extraction and automatic replacement of baked-in scene rocks are not implemented by this update.

## Persistence and targets

The editor retains the existing PortableLayerStore publication contract and revision checks. Device drafts remain local until the owner publishes. Backgrounds use `part=background`, and the Asgard Home top section uses `page=Asgard&part=top-background`. Ordinary added elements use the current exact page/store/aisle/part/layer target. These scopes must not be silently widened.

The Studio reads the selected top background before its lensing and foreground passes, keeping the existing black holes, names, badges, and feed above it. No existing saved background, app release, or catalog row was rewritten by this code change.

## App integration

`flutter/studio_page_elements.dart` is a new companion surface for published elements, pinned to `runtime/elements-20261203-v2/studio-elements-surface.html`. The previously published elements-v1 and transfer-v3 runtimes remain unchanged. The companion must be placed inside the actual native page's Stack/clip at the intended bounds and plane. For the Home header, pass `page: Asgard`, `part: top-background`, and the header dimensions, below the foreground black holes and labels. For ordinary page additions, use the exact page target and appropriate overlay plane.

The companion does not install itself into FlutterFlow pages. Dart compilation, native placement, and device testing are still required before calling an app release complete. This runtime supports the shared added image/video, text, button, frame, gradient, and debris layers; source-screen component frames require the existing component host and are not packaged in this added-elements runtime.

## Checks

Targeted tests cover catalog categories, complete particle controls, deterministic movement and reentry, pause/interaction behavior, per-rock decorations, symbol normalization and rendering, atomic element addition and cancellation, cross-page picker races, exact published targets, and renderer lifecycle. Interactive Studio checks are performed separately from native app validation.
