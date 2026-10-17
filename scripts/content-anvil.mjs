// room-types-17 (owner 2026-10-17: "can you adjust the anvil slightly yourself? … the big gray boulder that the anvil is
// sitting on just does not fit. maybe remove it and put the anvil directly on the floor"): the one owner-asked edit of an
// RD take. From RD take 2 (art/PROMPTS.md batch 19) the anvil is kept pixel for pixel down to its flared foot (rows 0–23);
// the sandstone block under it is dropped, the foot is closed by a 1-px dark line where it meets the floor, and a soft
// see-through shadow (black, ~35 % alpha, so it darkens whichever floor variant is under it) grounds it. The canvas is
// trimmed so the foot stands on the slot's contact line.
// Owner 2026-10-17 ("give the anvil something to stand on, like a square slab that sits on the floor"): the anvil now stands
// on the shared low square stone slab (scripts/lib/content-slab.mjs).
// (A hand-drawn hammer and quench bucket were tried and rejected 2026-10-17: "pixelated random stuff" next to the RD anvil —
// the room's props come from RD instead.) Usage: node scripts/content-anvil.mjs → art/gen/content_anvil_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { makeSlab, overSlab } from './lib/content-slab.mjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/content_anvil-take2.png'));
const W = 48, H = 38, FOOT = 23; // last anvil row; the block starts under it
const out = new PNG({ width: W, height: H });
const at = (p, x, y) => (y * p.width + x) * (p.data.length / (p.width * p.height));
const isWhite = (i) => src.data[i] > 235 && src.data[i + 1] > 235 && src.data[i + 2] > 235;
// sandstone of the block: warm, light (R − B > 25 and R > 100), never the anvil's cool greys or the orange-hot spot (rows ≤ 9)
const isBlock = (i, y) => y >= 20 && src.data[i] - src.data[i + 2] > 15 && src.data[i] > 90 && !(src.data[i] > 200 && src.data[i + 1] < 160);
const opaque = (x, y) => out.data[(y * W + x) * 4 + 3] === 255;
const put = (x, y, rgb, a = 255) => { const o = (y * W + x) * 4; out.data[o] = rgb[0]; out.data[o + 1] = rgb[1]; out.data[o + 2] = rgb[2]; out.data[o + 3] = a; };

// 1. the anvil, rows 0..FOOT, untouched (white background and block pixels left out; in the foot row only the anvil's span)
for (let y = 0; y <= FOOT; y++) for (let x = 0; x < W; x++) {
  const i = at(src, x, y);
  if (isWhite(i) || isBlock(i, y)) continue;
  if (y === FOOT && (x < 14 || x > 37)) continue; // the block's own outline beside the foot
  put(x, y, [src.data[i], src.data[i + 1], src.data[i + 2]]);
}
// 2. the anvil over the shared slab (scripts/lib/content-slab.mjs), its foot closed by a dark line (the take's own outline colour)
const OUTLINE = [5, 4, 4];
for (let x = 0; x < W; x++) if (opaque(x, FOOT)) put(x, FOOT + 1, OUTLINE);
const done = overSlab(makeSlab(W, H, 17, { y0: 24, y1: 27, cx: 25.5, cy: 24.5, rx: 14, ry: 2.6 }), out);
fs.writeFileSync('art/gen/content_anvil_01.png', PNG.sync.write(done));
console.log('wrote art/gen/content_anvil_01.png', W, H);
