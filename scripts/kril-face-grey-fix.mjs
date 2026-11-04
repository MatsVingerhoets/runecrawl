// task-pool-04: K'ril's RD idle take 2 (PROMPTS 130) — owner 2026-11-04: "in one of the kril frames the head looks a bit
// weird, gray pixels appear for no reason". In frame 1 RD paints the blade grey (#76797c) onto the left of his face and chin
// (x 38–42, rows 58–64 of the 104 × 104 frame; the still has no grey there) and frame 8 has one stray pixel of it. Those
// pixels take frame 2's pixel at the same place (the head does not move between frames 1 and 2). Nothing else changes.
// Usage: node scripts/kril-face-grey-fix.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const F = 104, C = s.width / F, BOX = { x0: 30, x1: 48, y0: 50, y1: 66 }, GREY = 0x76797cff;
const at = (img, f, x, y) => ((Math.floor(f / C) * F + y) * img.width + (f % C) * F + x) * 4;
let n = 0;
for (const f of [0, 7]) for (let y = BOX.y0; y <= BOX.y1; y++) for (let x = BOX.x0; x <= BOX.x1; x++) {
  const j = at(o, f, x, y);
  if (o.data.readUInt32BE(j) === GREY) { o.data.set(s.data.subarray(at(s, 1, x, y), at(s, 1, x, y) + 4), j); n++; }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`face grey: ${n} px`);
if (ba) { // frame 1 and frame 8 heads, before | after, 8×
  const K = 8, X0 = 22, Y0 = 36, w = 36 * K, h = 34 * K, B = new PNG({ width: (w + 6) * 4, height: h });
  [[s, 0], [o, 0], [s, 7], [o, 7]].forEach(([img, f], n) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(img, f, X0 + Math.floor(x / K), Y0 + Math.floor(y / K));
    const c = img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : [70, 70, 70];
    B.data.set([...c, 255], (y * B.width + n * (w + 6) + x) * 4);
  } });
  fs.writeFileSync(ba, PNG.sync.write(B));
}
