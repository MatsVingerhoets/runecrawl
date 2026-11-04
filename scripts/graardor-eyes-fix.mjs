// task-pool-04: Graardor's RD idle (PROMPTS row 121) — owner 2026-11-03: "the 6fps one is good except for the eyes, they get
// really big for no reason" → (first fix: each white eye block shrunk to one cream px) "the eyes are dancing around
// especially the left one, just keep the eyes intact from frame 1". So: every frame gets frame 1's own eye patch (x 34–41,
// rows 17–20 of the 88 × 96 frame: both eyes with the skin around them), moved along with the head by that frame's
// offset (dx, dy), after RD's white eye blocks are first turned into the skin around them. Nothing else changes.
// Usage: node scripts/graardor-eyes-fix.mjs <raw-sheet.png> <out.png> "<dx,dy per frame: 0,0 0,1 …>" [faces.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, offs, faces] = process.argv.slice(2);
const OFF = offs.trim().split(/\s+/).map((p) => p.split(',').map(Number));
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 88, FH = 96, C = s.width / FW, N = C * (s.height / FH), FACE = { x0: 30, x1: 42, y0: 12, y1: 34 }, PATCH = { x0: 34, x1: 41, y0: 17, y1: 20 };
const at = (x, y) => (y * s.width + x) * 4;
const white = (x, y) => { const i = at(x, y); return s.data[i + 3] && s.data[i] > 0xf0 && s.data[i + 1] > 0xf0 && s.data[i + 2] > 0xf0; };
let changed = 0;
for (let f = 0; f < N; f++) {
  const ox = (f % C) * FW, oy = Math.floor(f / C) * FH, [dx, dy] = OFF[f];
  // RD's white eye blocks → the commonest non-white colour around each pixel (the skin)
  for (let y = FACE.y0; y <= FACE.y1; y++) for (let x = FACE.x0; x <= FACE.x1; x++) {
    if (!white(ox + x, oy + y)) continue;
    const cnt = new Map();
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = at(ox + x + a, oy + y + b); if (!s.data[i + 3] || white(ox + x + a, oy + y + b)) continue; const k = s.data.readUInt32BE(i); cnt.set(k, (cnt.get(k) ?? 0) + 1); }
    const best = [...cnt].sort((p, q) => q[1] - p[1])[0];
    if (best) { o.data.writeUInt32BE(best[0] >>> 0, at(ox + x, oy + y)); changed++; }
  }
  // frame 1's eye patch, moved with the head
  if (f) for (let y = PATCH.y0; y <= PATCH.y1; y++) for (let x = PATCH.x0; x <= PATCH.x1; x++) {
    const i = at(x, y), j = at(ox + x + dx, oy + y + dy);
    if (!s.data[i + 3] || !o.data[j + 3]) continue; // only inside the face, never onto the outline's outside
    o.data.set(s.data.subarray(i, i + 4), j); changed++;
  }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${N} frames; ${changed} px set`);
if (faces) { // RD raw (top) / fixed (bottom), faces only, 10×
  const K = 10, CW = 24, CH = 22, b = new PNG({ width: CW * K * N, height: CH * K * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < CH * K; y++) for (let x = 0; x < CW * K; x++) {
    const X = (f % C) * FW + 24 + Math.floor(x / K), Y = Math.floor(f / C) * FH + 8 + Math.floor(y / K), i = (Y * img.width + X) * 4;
    let c = img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : [255, 0, 255];
    if (x % K === 0 || y % K === 0) c = c.map((v) => v * 0.75);
    b.data.set([...c, 255], ((row * (CH * K + 4) + y) * b.width + f * CW * K + x) * 4);
  }
  fs.writeFileSync(faces, PNG.sync.write(b));
}
