// room-types-17 (folded into board-hd-06): the Joker's Room board prop — the jester's hat of the approved modal icon, an RD
// take (art/PROMPTS.md batch 19) untouched except its own background colour → transparent and a trim, standing on the shared
// slab (scripts/lib/content-slab.mjs) like the Smith's Anvil, so the special rooms read as one kit. Take 2 on a 32 × 28
// canvas: the hat stays below the hero's size (take 1 at 48 × 40 was hero-sized and hid the slab). The hat's lowest row sits
// 8 rows into the slab's top face, as deep as the anvil's foot. Usage: node scripts/content-joker.mjs → art/gen/content_joker_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { makeSlab, overSlab } from './lib/content-slab.mjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/content_joker-take2.png'));
const ch = src.data.length / (src.width * src.height);
const px = (x, y) => [0, 1, 2].map((c) => src.data[(y * src.width + x) * ch + c]);
const bg = px(0, 0);
const isBg = (x, y) => px(x, y).reduce((d, v, c) => d + Math.abs(v - bg[c]), 0) <= 90; // ±90: the take has near-white specks on its outline and no near-white art of its own
// background: flood fill from every edge pixel (the take's own corner colour)
const seen = new Uint8Array(src.width * src.height);
const stack = [];
for (let x = 0; x < src.width; x++) stack.push([x, 0], [x, src.height - 1]);
for (let y = 0; y < src.height; y++) stack.push([0, y], [src.width - 1, y]);
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < 0 || y < 0 || x >= src.width || y >= src.height || seen[y * src.width + x] || !isBg(x, y)) continue;
  seen[y * src.width + x] = 1;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
let x0 = src.width, y0 = src.height, x1 = -1, y1 = -1;
for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) if (!seen[y * src.width + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const hw = x1 - x0 + 1, hh = y1 - y0 + 1;
const W = 48, SY = hh - 8, H = SY + 18 + 2; // slab: top face SY..SY+11, front face 6 rows, 2 rows of floor shadow
const hat = new PNG({ width: W, height: H });
hat.data.fill(0);
const ox = Math.floor((W - hw) / 2);
for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
  if (seen[y * src.width + x]) continue;
  hat.data.set([...px(x, y), 255], ((y - y0) * W + ox + x - x0) * 4);
}
const done = overSlab(makeSlab(W, H, SY, { y0: hh - 2, y1: hh + 1, cx: 24.5, cy: hh - 0.5, rx: hw / 2, ry: 2.4 }), hat);
fs.writeFileSync('art/gen/content_joker_01.png', PNG.sync.write(done));
console.log('wrote art/gen/content_joker_01.png', W, H, `(hat ${hw} × ${hh})`);
