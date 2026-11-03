// task-pool-04: Graardor's RD idle (PROMPTS row 121) — owner 2026-11-03: "the 6fps one is good except for the eyes, they get
// really big for no reason". In the still his eyes are 1–3 cream px (#d7cda9); in frames 2–6 RD drew each as a 2 × 2 block
// of pure white. Per frame, inside the face only (x 30–42 of the 88 × 96 frame; the white glints on the shoulder spikes at
// x ≥ 43 stay): each white group keeps ONE cream px at its inner bottom corner (towards the other eye), the rest takes the
// commonest non-white colour around it (the skin). A lone white px (a tusk glint) just turns cream. Nothing else changes.
// Usage: node scripts/graardor-eyes-fix.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 88, FH = 96, C = s.width / FW, N = C * (s.height / FH), FACE = { x0: 30, x1: 42, y0: 12, y1: 34 };
const CREAM = [0xd7, 0xcd, 0xa9];
const at = (x, y) => (y * s.width + x) * 4;
const white = (x, y) => { const i = at(x, y); return s.data[i + 3] && s.data[i] > 0xf0 && s.data[i + 1] > 0xf0 && s.data[i + 2] > 0xf0; };
let changed = 0;
for (let f = 0; f < N; f++) {
  const ox = (f % C) * FW, oy = Math.floor(f / C) * FH, seen = new Set(), groups = [];
  for (let y = FACE.y0; y <= FACE.y1; y++) for (let x = FACE.x0; x <= FACE.x1; x++) {
    if (seen.has(`${x},${y}`) || !white(ox + x, oy + y)) continue;
    const g = [], st = [[x, y]]; seen.add(`${x},${y}`);
    while (st.length) { const [a, b] = st.pop(); g.push([a, b]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${a + dx},${b + dy}`; if (a + dx >= FACE.x0 && a + dx <= FACE.x1 && !seen.has(k) && white(ox + a + dx, oy + b + dy)) { seen.add(k); st.push([a + dx, b + dy]); } } }
    groups.push(g);
  }
  const mid = groups.length ? groups.reduce((n, g) => n + g.reduce((m, [x]) => m + x, 0) / g.length, 0) / groups.length : 0;
  for (const g of groups) {
    const cx = g.reduce((m, [x]) => m + x, 0) / g.length, bottom = Math.max(...g.map(([, y]) => y));
    const row = g.filter(([, y]) => y === bottom).sort((a, b) => (cx < mid ? b[0] - a[0] : a[0] - b[0]));
    const keep = row[0];
    for (const [x, y] of g) {
      const j = at(ox + x, oy + y);
      if (x === keep[0] && y === keep[1]) { o.data.set([...CREAM, 255], j); changed++; continue; }
      const cnt = new Map();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const i = at(ox + x + dx, oy + y + dy); if (!s.data[i + 3] || white(ox + x + dx, oy + y + dy)) continue; const k = s.data.readUInt32BE(i); cnt.set(k, (cnt.get(k) ?? 0) + 1); }
      const best = [...cnt].sort((a, b) => b[1] - a[1])[0];
      if (best) { o.data.writeUInt32BE(best[0] >>> 0, j); changed++; }
    }
  }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${N} frames; ${changed} face px changed`);
if (ba) { // before (top) / after (bottom), faces only, 10×
  const K = 10, CW = 24, CH = 22, b = new PNG({ width: CW * K * N, height: CH * K * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < CH * K; y++) for (let x = 0; x < CW * K; x++) {
    const X = (f % C) * FW + 24 + Math.floor(x / K), Y = Math.floor(f / C) * FH + 12 + Math.floor(y / K), i = (Y * img.width + X) * 4;
    let c = img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : [255, 0, 255];
    if (x % K === 0 || y % K === 0) c = c.map((v) => v * 0.75);
    b.data.set([...c, 255], ((row * (CH * K + 4) + y) * b.width + f * CW * K + x) * 4);
  }
  fs.writeFileSync(ba, PNG.sync.write(b));
}
