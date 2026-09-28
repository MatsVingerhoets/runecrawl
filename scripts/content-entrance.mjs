// Content kit ticket 2: the tomb entrance, authored on the kit palette (art/CONTENT-KIT.md).
// A recessed stone stairway seen straight from above: two sandstone curbs, five treads that step
// down (darker) toward the far end, which is a dark opening. 20×16 authored → 40×32 on screen.
// Usage: node scripts/content-entrance.mjs  → art/gen/content_entrance_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const W = 20, H = 16;
const C = {
  joint: '#2c1f10', deep: '#1e150a', curb: '#745c3a', curbTop: '#896a3e', curbShade: '#5f4828',
  treads: ['#715836', '#634b2b', '#5c4527', '#523c20', '#48351e', '#352615'],
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const png = new PNG({ width: W, height: H });
const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };

// curbs: 3 px wide on the left and right, 2 px across the far (top) end; light top row, joint line inside
rect(0, 0, 3, H, C.curb); rect(W - 3, 0, 3, H, C.curb); rect(0, 0, W, 2, C.curb);
rect(0, 0, W, 1, C.curbTop); rect(0, 0, 1, H, C.curbTop); rect(W - 1, 0, 1, H, C.curbShade);
rect(0, H - 1, 3, 1, C.curbShade); rect(W - 3, H - 1, 3, 1, C.curbShade);
put(9, 0, C.joint); put(10, 0, C.joint); put(0, 7, C.joint); put(1, 7, C.joint); put(W - 2, 9, C.joint); put(W - 1, 9, C.joint); // block joints in the curbs
rect(2, 1, 1, H - 1, C.joint); rect(W - 3, 1, 1, H - 1, C.joint); rect(2, 1, W - 4, 1, C.joint); // inner joint line
// stairwell interior: x 3..16 (14 wide), y 2..15; far end = dark opening (2 rows), then treads stepping lighter toward the near end
const x0 = 3, iw = W - 6;
rect(x0, 2, iw, 2, C.deep);
// treads (far → near, 2 rows each, lighter toward the room) with a riser row one step darker under each
const steps = [[4, '#352615', '#2c1f10'], [6, '#48351e', '#352615'], [8, '#5c4527', '#48351e'], [10, '#634b2b', '#523c20'], [12, '#6a512f', '#5c4527'], [14, '#715836', '#634b2b']];
for (const [y, tread, riser] of steps) { rect(x0, y, iw, 1, tread); rect(x0, y + 1, iw, 1, riser); }
rect(x0, H - 1, iw, 1, C.joint); // threshold line where the stair meets the floor
fs.writeFileSync('art/gen/content_entrance_01.png', PNG.sync.write(png));
console.log('wrote art/gen/content_entrance_01.png', W, H);
