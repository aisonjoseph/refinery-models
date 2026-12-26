# Refinery models

Interactive 3D models of refinery process units, published with GitHub Pages at
https://aisonjoseph.github.io/refinery-models/

| Unit | Folder |
| --- | --- |
| Crude and vacuum unit | `models/crude-vacuum-unit/` |

Layouts, equipment sizes and operating conditions are estimates. The models are for presentations and training, not engineering design.

## Add a process unit

1. Create `models/<unit-name>/` with an `index.html` for the viewer and a 3:2 `preview.jpg`. The crude and vacuum unit is a working example: `plant.js` holds the geometry and equipment data, `index.html` the viewer.
2. Add an entry to `models.json`. The home page builds its list from that file. `glb` is optional.
3. Push to `main`. The site updates by itself.

three.js 0.180.0 is bundled in `vendor/three/` (MIT licence).

## Run it locally

    python3 -m http.server

Then open http://localhost:8000.
