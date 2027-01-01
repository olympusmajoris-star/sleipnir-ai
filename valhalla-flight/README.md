# Valhalla flight, paper map (studio workspace)

Open `index.html`. Keep all 13 files together; paths are relative. Replaces the aerial photo version (commit c097dac).

- `p/` wide paper map, `paper.js` draws the close-up map, `near.json` streets, water and building outlines around the stores.
- `dN.js` day storefronts and `nN.js` night storefronts by food type, sky removed (replace `streetN.js`, delete those). Each is laid on the store's own 3D wall, its sidewalk on the ground.
- Day and night follow the real sun. The studio controls can hold it on Day or Night.
- Swipe: drag or flick anywhere at a store to slide along stores of the same type. Loops, never snaps, never shows black.
- One camera move from the map to the door. No image swap.
- On a computer the sliders show beside the phone. On a phone they never show. Settings key: `valhalla-paper-settings`.
- Loads three.js r128 from cdnjs and fonts from Google Fonts.
- Map data: OpenStreetMap contributors (ODbL), OpenMapTiles, OpenFreeMap. Keep the credit on screen.
- Some store locations are corrected in this preview only, not in the database.
