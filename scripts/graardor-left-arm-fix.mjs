// task-pool-04: Graardor's RD idle — owner 2026-11-04: "i am talking about his right arm … his real right arm not mirrored"
// (red mark on the viewer's LEFT arm). From frame 3 RD swings that fist in over the belly and fills the gap between arm and
// belly with flat grey/dark fill — the same fault as on his other arm (scripts/graardor-arm-gap-fix.mjs), and the same fix:
// frames 2–8 get frame 1's whole arm (x 0–22, rows 36–68 of the 88 × 96 frame, transparency included), so the gap stays
// open in every frame. Torso, belt and loincloth (x ≥ 23) are left as RD drew them.
// Usage: node scripts/graardor-left-arm-fix.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 88, FH = 96, C = s.width / FW, N = C * (s.height / FH), ARM = { x0: 0, x1: 22, y0: 36, y1: 68 };
const at = (img, f, x, y) => ((Math.floor(f / C) * FH + y) * img.width + (f % C) * FW + x) * 4;
let set = 0;
for (let f = 1; f < N; f++) for (let y = ARM.y0; y <= ARM.y1; y++) for (let x = ARM.x0; x <= ARM.x1; x++) {
  const i = at(s, 0, x, y), j = at(o, f, x, y);
  if (s.data.readUInt32BE(i) !== o.data.readUInt32BE(j)) { o.data.set(s.data.subarray(i, i + 4), j); set++; }
}
// Right of that box RD's old fist leaves green knuckles and their outline over the belly edge (x 23–27, rows 59–68):
// those green pixels take frame 1's pixel; belly, loincloth and their outlines stay.
let fist = 0;
for (let f = 1; f < N; f++) for (let y = 59; y <= 68; y++) for (let x = 23; x <= 27; x++) {
  const i = at(s, 0, x, y), j = at(o, f, x, y), [r, g] = o.data.subarray(j, j + 2);
  const green = o.data[j + 3] && g > r + 12;
  if (green) { o.data.set(s.data.subarray(i, i + 4), j); fist++; }
}
// What the fist leaves after that: loose specks in the gap (opaque, not loincloth, 3+ transparent neighbours → frame 1's
// pixel, repeated) and, where RD drew the loincloth further left than frame 1, a cream edge with no outline (a cream pixel
// next to the gap gets the outline colour, as RD outlines it everywhere else).
const op = (f, x, y) => o.data[at(o, f, x, y) + 3] > 0, cream = (j) => o.data[j] > 150 && o.data[j + 1] > 140 && o.data[j] > o.data[j + 2] + 20;
const INK = o.data.subarray(at(o, 0, 26, 59), at(o, 0, 26, 59) + 4).slice();
let specks = 0, edge = 0;
for (let f = 1; f < N; f++) {
  for (let again = true; again;) {
    again = false;
    for (let y = 59; y <= 69; y++) for (let x = 20; x <= 27; x++) {
      const j = at(o, f, x, y), i = at(s, 0, x, y);
      if (!o.data[j + 3] || cream(j) || s.data.readUInt32BE(i) === o.data.readUInt32BE(j)) continue;
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !op(f, x + dx, y + dy)).length >= 3) { o.data.set(s.data.subarray(i, i + 4), j); specks++; again = true; }
    }
  }
  for (let y = 59; y <= 69; y++) for (let x = 20; x <= 27; x++) {
    const j = at(o, f, x, y);
    if (o.data[j + 3] && cream(j) && [[-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !op(f, x + dx, y + dy))) { o.data.set(INK, j); edge++; }
  }
}
console.log(`specks ${specks} px, loincloth edge ${edge} px`);
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`old fist leftovers: ${fist} px`);
console.log(`frame 1's left arm into frames 2–${N}: ${set} px changed`);
if (ba) { // before (top) / after (bottom), left half of each frame, 5×
  const K = 5, X1 = 48, Y0 = 24, Y1 = 88, w = X1 * K, h = (Y1 - Y0) * K, b = new PNG({ width: (w + 4) * N, height: h * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(img, f, Math.floor(x / K), Y0 + Math.floor(y / K));
    const c = img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : [255, 0, 255];
    b.data.set([...c, 255], ((row * (h + 4) + y) * b.width + f * (w + 4) + x) * 4);
  }
  fs.writeFileSync(ba, PNG.sync.write(b));
}
