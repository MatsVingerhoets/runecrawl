// Marker kit: gameplay markers drawn in the world, authored on the content palette (art/CONTENT-KIT.md, ui_marker_*).
// ui_marker_oneway_01: an arrow pointing +x (east); the renderer rotates it in 90° steps. 10×9 authored → 20×18 screen.
// ui_marker_ca_01 (ca-05): the Combat Achievement badge on a Monster Room with a CA bonus — two crossed swords, points
// up, crimson blades (the challenge barrier's CRIMSON ramp) and gold hilts. 11×11 authored → 22×22 screen.
// Usage: node scripts/marker-kit.mjs  → art/gen/ui_marker_oneway_01.png, art/gen/ui_marker_ca_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const MARKERS = {
  ui_marker_oneway_01: {
    map: [
      '....oo....',
      '....oLo...',
      'oooooLLo..',
      'oBBBBBBBo.',
      'oBBBBBBBBo',
      'oSSSSSSSo.',
      'oooooSSo..',
      '....oSo...',
      '....oo....',
    ],
    ink: { o: '#2c1f10', L: '#8c7a5c', B: '#7e6e50', S: '#5f4828' }, // outline, lit tip, dusty beige body (lum 111, under the highlight cap), shaded bottom edge
  },
  ui_marker_ca_01: {
    map: [
      '.o.......o.',
      'oPo.....oPo',
      'oMRo...oRMo',
      '.oMRo.oRMo.',
      '..oMRoRMo..',
      '..ooMRMoo..',
      '.oGoRMRoGo.',
      '..oGoooGo..',
      '.oDoGoGoDo.',
      'oGo.o.o.oGo',
      '.o.......o.',
    ],
    ink: { o: '#160406', P: '#f0b4ae', R: '#c24c56', M: '#86202e', D: '#340a10', G: '#d6a24a' }, // CRIMSON outline / peak / rim / light / deep + a gold hilt
  },
};
for (const [name, { map, ink }] of Object.entries(MARKERS)) {
  const W = map[0].length, H = map.length;
  const png = new PNG({ width: W, height: H });
  map.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(ink[ch].slice(i, i + 2), 16));
    const o = (y * W + x) * 4; png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255;
  }));
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png));
  console.log(`wrote art/gen/${name}.png`, W, H);
}
