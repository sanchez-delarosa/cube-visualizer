# Cube Algorithm Visualizer

A three.js site that plays the F2L, OLL, PLL and 4-look last layer algorithms
from the CubeSkills sheets on a 3D cube.

## Run it

The site uses JavaScript modules, so it needs a local web server (opening
`index.html` directly from disk will not work). From this folder:

```
python -m http.server 8765
```

Then open http://localhost:8765 in a browser. There is no build step and it
works offline; three.js is in `vendor/`.

## Controls

- Drag to rotate the cube, scroll to zoom.
- Space: play / pause. Left / Right: step one move. Home / End: start / end.
- Up / Down: previous / next case.
- Click any move to jump to the position right after it.

## Files

- `js/data.js`: every algorithm, grouped as on the sheets. Edit this to add or change algorithms.
- `js/cube.js`: cube model and notation parser (no rendering).
- `js/cases.js`: builds the start position of each case from its algorithm.
- `js/diagram.js`: the 2D thumbnails.
- `js/viewer.js`: the three.js cube and turn animation.
- `js/app.js`: the interface.
- `verify.html`: runs the checks in `js/verify.js` over every algorithm.
