// board-hd-06 (owner 2026-10-23: "the weird thing about this animation still is the teeth moving, can you fix this yourself?"):
// a scripted fix of RD's mimic breathing loop (PROMPTS batch 19 row 58, take 1), using only the take's own pixels.
//  - lid + upper teeth (rows above B): frame 0's lid, moved rigidly by the frame's lift (RD's top row vs frame 0's);
//    the rows a lift opens up repeat frame 0's top mouth row (row B: side planks + dark mouth, no teeth);
//  - box + lower teeth (rows from B): frame 0's, so they never move;
//  - the tongue (its pinks, plus a 1-px ring for its outline, in frame 0 or the frame): the frame's own pixels, so it still sways.
// usage: node scripts/mimic-breathe-fix.mjs <in sheet> <out sheet>  (4 × 2 frames of 48 × 48)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out] = process.argv.slice(2);
const src = PNG.sync.read(fs.readFileSync(inp));
const dst = PNG.sync.read(fs.readFileSync(inp));
const W = src.width, F = 48, B = 27;
const TONGUE = new Set(['183,85,95', '223,130,135', '245,175,175', '242,234,211']);
const at = (f, x, y) => ((Math.floor(f / 4) * F + y) * W + (f % 4) * F + x) * 4;
const rgb = (f, x, y) => { const i = at(f, x, y); return src.data[i + 3] ? `${src.data[i]},${src.data[i + 1]},${src.data[i + 2]}` : ''; };
const copy = (f, x, y, sf, sx, sy) => { const d = at(f, x, y); if (sy < 0 || sy >= F) { dst.data.fill(0, d, d + 4); return; } const s = at(sf, sx, sy); for (let k = 0; k < 4; k++) dst.data[d + k] = src.data[s + k]; };
const top = (f) => { for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (src.data[at(f, x, y) + 3]) return y; return F; };
const tongue = (f, x, y) => x >= 0 && y >= 0 && x < F && y < F && TONGUE.has(rgb(f, x, y));
const nearTongue = (f, x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (tongue(f, x + dx, y + dy) || tongue(0, x + dx, y + dy)) return true; return false; };

const top0 = top(0);
for (let f = 1; f < 8; f++) {
  const lift = top(f) - top0; // −1 = the lid one pixel up
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    if (y < B) copy(f, x, y, 0, x, y - lift < B ? y - lift : B); // under a lifted lid the mouth stretches: frame 0's top mouth row again
    else if (!nearTongue(f, x, y)) copy(f, x, y, 0, x, y);
  }
  console.log('frame', f, 'lift', lift);
}
fs.writeFileSync(out, PNG.sync.write(dst));
