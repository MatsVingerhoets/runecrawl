// task-pool-04: KBD still take 2 — the tail ran off the right edge (owner: "his tail is cut off too … fix the head and tail").
// The tail end comes from RD's outpainting ($0.18) of the right 64 columns flattened on white, 16 px wider
// (`kbd-tail-out.png`; RD kept the original pixels, the new strip uses only the sprite's own colours). Here: white → transparent,
// the strip's edge pixels get the black outline (RD left the loop's outer edge unoutlined; its pale specks there read as
// a halo) — except the pale fin tips above row 40, and the strip goes onto the head-fixed still. Plus the 1-px nick in the back head's top outline at the snout
// seam (owner: "still a minor gap"): (10, 61) gets the outline colour.
// Owner 2026-11-04 (circled): the spiky fin on top of the loop "does not belong" → everything above the loop's top arm
// (rows ≤ 42, x ≥ 146: the fin and its stem) is cleared, and the arm's top row (43) closed with the outline.
// Usage: node scripts/kbd-tail-fix.mjs <head-fixed.png> <tail-out.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [headSrc, tailSrc, out] = process.argv.slice(2);
const h = PNG.sync.read(fs.readFileSync(headSrc)), t = PNG.sync.read(fs.readFileSync(tailSrc));
const CROP = 64, NEW = t.width - CROP, X = h.width - CROP; // the crop's left edge on the head-fixed canvas
const o = new PNG({ width: h.width + NEW, height: h.height });
PNG.bitblt(h, o, 0, 0, h.width, h.height, 0, 0);
const white = (x, y) => x < 0 || y < 0 || x >= t.width || y >= t.height || [0, 1, 2].every((c) => t.data[(y * t.width + x) * 4 + c] >= 235);
let outlined = 0;
for (let y = 0; y < t.height; y++) for (let x = CROP; x < t.width; x++) {
  if (white(x, y)) continue;
  const i = (y * t.width + x) * 4, d = (y * o.width + X + x) * 4;
  const [r, g, b] = t.data.slice(i, i + 3), sum = r + g + b, edge = white(x - 1, y) || white(x + 1, y) || white(x, y - 1) || white(x, y + 1);
  if (edge && sum > 20 && (sum < 300 || y >= 40)) { o.data.set([0, 0, 0, 255], d); outlined++; } else o.data.set([r, g, b, 255], d);
}
o.data.set([0, 0, 0, 255], (61 * o.width + 10) * 4);
let fin = 0;
for (let y = 0; y <= 42; y++) for (let x = 146; x < o.width; x++) { const d = (y * o.width + x) * 4; if (o.data[d + 3]) { o.data.fill(0, d, d + 4); fin++; } }
for (let x = 146; x < o.width; x++) { const d = (43 * o.width + x) * 4; if (o.data[d + 3] && o.data[d] + o.data[d + 1] + o.data[d + 2] > 20) o.data.set([0, 0, 0, 255], d); }
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${o.width} × ${o.height}; tail strip ${NEW} px, ${outlined} edge px outlined, head nick sealed, fin removed (${fin} px)`);
