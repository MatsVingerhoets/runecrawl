// task-pool-04: Zilyana's RD idle take 1 (PROMPTS 131) — owner 2026-11-04: "can you keep the idle animation of zilyana but fix
// the colors yourself?". Frames 1, 2 and 5 are right; in 3, 4, 6, 7 and 8 RD keeps the shapes and the motion but swaps
// and collapses the colours (blue hair, gold wings, grey shield). Each bad frame is recoloured from the nearest good frame
// (3, 4 ← 2; 6, 7, 8 ← 5), shapes untouched:
// 1. motion: for every pixel, the offset (≤ 3 px) where its 7 × 7 neighbourhood of silhouette + dark outline matches the
//    good frame best — the outline and silhouette keep their shape when the colours go wrong;
// 2. colour: every pixel of bad colour c takes the colour most often found, at those offsets, under the pixels of the same
//    bad colour c within 5 px of it. So hair, wings and shield each get their own colour back, and only good-frame colours
//    are used. Transparency is never changed.
// 3. frames 4 and 8 lose shapes too, not just colours (wing drapes down to thin lines, shield half transparent, streaks over
//    her head and under her feet in 8): they repeat their recoloured neighbour (4 = 3, 8 = 7), so the motion stays RD's.
// Usage: node scripts/zilyana-idle-recolour.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 104, FH = 96, C = s.width / FW, N = C * (s.height / FH), REF = { 2: 1, 3: 1, 5: 4, 6: 4, 7: 4 }, R = 3, P = 3, W = 5;
const at = (f, x, y) => ((Math.floor(f / C) * FH + y) * s.width + (f % C) * FW + x) * 4;
const inside = (x, y) => x >= 0 && y >= 0 && x < FW && y < FH;
const cls = (f, x, y) => { if (!inside(x, y)) return 0; const i = at(f, x, y); if (!s.data[i + 3]) return 0; return s.data[i] + s.data[i + 1] + s.data[i + 2] < 120 ? 2 : 1; };
const col = (f, x, y) => s.data.readUInt32BE(at(f, x, y));
for (const [fs_, gs] of Object.entries(REF)) {
  const f = +fs_, g = gs;
  const off = new Map();
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    if (!cls(f, x, y)) continue;
    let best = null;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      let e = Math.abs(dx) + Math.abs(dy) > 0 ? 0.5 : 0; // ties: stay put
      for (let v = -P; v <= P; v++) for (let u = -P; u <= P; u++) if (cls(f, x + u, y + v) !== cls(g, x + u + dx, y + v + dy)) e++;
      if (!best || e < best.e) best = { dx, dy, e };
    }
    if (cls(g, x + best.dx, y + best.dy)) off.set(y * FW + x, best);
  }
  let changed = 0;
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    if (!cls(f, x, y)) continue;
    const c = col(f, x, y), votes = new Map();
    for (let v = -W; v <= W; v++) for (let u = -W; u <= W; u++) {
      const qx = x + u, qy = y + v, d = off.get(qy * FW + qx);
      if (!d || !inside(qx, qy) || col(f, qx, qy) !== c) continue;
      const k = col(g, qx + d.dx, qy + d.dy), wgt = u === 0 && v === 0 ? 2 : 1;
      votes.set(k, (votes.get(k) || 0) + wgt);
    }
    if (!votes.size) continue;
    const k = [...votes].sort((a, b) => b[1] - a[1])[0][0];
    const j = at(f, x, y);
    if (k !== c) { o.data.writeUInt32BE(k, j); changed++; }
  }
  console.log(`frame ${f + 1} ← frame ${g + 1}: ${changed} px recoloured`);
}
for (const [f, g] of [[3, 2], [7, 6]]) PNG.bitblt(o, o, (g % C) * FW, Math.floor(g / C) * FH, FW, FH, (f % C) * FW, Math.floor(f / C) * FH);
fs.writeFileSync(out, PNG.sync.write(o));
if (ba) { // before (top) / after (bottom), all frames, 3×
  const K = 3, w = FW * K, h = FH * K, B = new PNG({ width: (w + 4) * N, height: h * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = ((Math.floor(f / C) * FH + Math.floor(y / K)) * img.width + (f % C) * FW + Math.floor(x / K)) * 4;
    const c = img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : [80, 80, 80];
    B.data.set([...c, 255], ((row * (h + 4) + y) * B.width + f * (w + 4) + x) * 4);
  }
  fs.writeFileSync(ba, PNG.sync.write(B));
}
