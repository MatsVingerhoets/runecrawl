// room-types-17 (owner 2026-10-17: "can you adjust the anvil slightly yourself? … the big gray boulder that the anvil is
// sitting on just does not fit. maybe remove it and put the anvil directly on the floor"): the one owner-asked edit of an
// RD take. From RD take 2 (art/PROMPTS.md batch 19) the anvil is kept pixel for pixel down to its flared foot (rows 0–23);
// the sandstone block under it is dropped, the foot is closed by a 1-px dark line where it meets the floor, and a soft
// see-through shadow (black, ~35 % alpha, so it darkens whichever floor variant is under it) grounds it. The canvas is
// trimmed so the foot stands on the slot's contact line. Usage: node scripts/content-anvil.mjs → art/gen/content_anvil_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/content_anvil-take2.png'));
const W = 48, H = 30, FOOT = 23; // last anvil row; the block starts under it
const out = new PNG({ width: W, height: H });
const at = (p, x, y) => (y * p.width + x) * (p.data.length / (p.width * p.height));
const isWhite = (i) => src.data[i] > 235 && src.data[i + 1] > 235 && src.data[i + 2] > 235;
// sandstone of the block: warm, light (R − B > 25 and R > 100), never the anvil's cool greys or the orange-hot spot (rows ≤ 9)
const isBlock = (i, y) => y >= 20 && src.data[i] - src.data[i + 2] > 15 && src.data[i] > 90 && !(src.data[i] > 200 && src.data[i + 1] < 160);
const put = (x, y, rgb, a = 255) => { const o = (y * W + x) * 4; out.data[o] = rgb[0]; out.data[o + 1] = rgb[1]; out.data[o + 2] = rgb[2]; out.data[o + 3] = a; };
const opaque = (x, y) => out.data[(y * W + x) * 4 + 3] === 255;

// 1. the anvil, rows 0..FOOT, untouched (white background and block pixels left out; in the foot row only the anvil's span)
for (let y = 0; y <= FOOT; y++) for (let x = 0; x < W; x++) {
  const i = at(src, x, y);
  if (isWhite(i) || isBlock(i, y)) continue;
  if (y === FOOT && (x < 14 || x > 37)) continue; // the block's own outline beside the foot
  put(x, y, [src.data[i], src.data[i + 1], src.data[i + 2]]);
}
// 2. close the foot: a dark line under every foot column (the take's own outline colour)
const OUTLINE = [5, 4, 4];
const footRow = FOOT + 1;
for (let x = 0; x < W; x++) if (opaque(x, FOOT)) put(x, footRow, OUTLINE);
// 3. the shadow: a flat ellipse on the floor under the foot, drawn only where nothing else is
const SHADOW = [0, 0, 0], ALPHA = 90;
const cx = 25.5, cy = footRow - 0.5, rx = 17, ry = 4;
for (let y = footRow - 3; y < H; y++) for (let x = 0; x < W; x++) {
  if (opaque(x, y)) continue;
  if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) put(x, y, SHADOW, ALPHA);
}
fs.writeFileSync('art/gen/content_anvil_01.png', PNG.sync.write(out));
console.log('wrote art/gen/content_anvil_01.png', W, H);
