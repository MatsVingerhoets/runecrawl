// An approved 48 × 48 RD character still → the 64 × 64 transparent start frame for RD's advanced animations
// (team-characters-roster): the background flood-filled away from the edges — white, or the exact flat colours RD paints
// along the edges (Bob: cream + a grey floor strip) — pockets inside the figure stay,
// placed 1:1 at (8, 12) so nothing touches the canvas edge. Prints the feet row on the 64-px canvas.
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out] = process.argv.slice(2);
const a = PNG.sync.read(fs.readFileSync(src)), W = a.width, H = a.height;
const key = (i) => `${a.data[i * 4]},${a.data[i * 4 + 1]},${a.data[i * 4 + 2]}`;
const edge = new Map(); // colours along the canvas edge: ≥ 8 edge pixels = a painted background colour
for (let x = 0; x < W; x++) for (const i of [x, (H - 1) * W + x]) edge.set(key(i), (edge.get(key(i)) ?? 0) + 1);
for (let y = 0; y < H; y++) for (const i of [y * W, y * W + W - 1]) edge.set(key(i), (edge.get(key(i)) ?? 0) + 1);
// never the dark outline: Duradel's boots stand on the bottom edge, so their black sole outline counts ≥ 8 edge pixels
const bg = new Set([...edge].filter(([k, n]) => n >= 8 && k.split(',').slice(0, 3).reduce((s, v) => s + +v, 0) >= 60).map(([k]) => k));
// STRICT=1 (white armour — Sir Amik Varze): only the painted edge colours count, so near-white highlights (252,245,247) on
// the armour's edge stay
const white = (i) => (!process.env.STRICT && a.data[i * 4] >= 245 && a.data[i * 4 + 1] >= 245 && a.data[i * 4 + 2] >= 245) || bg.has(key(i));
const seen = new Uint8Array(W * H), st = [];
for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
while (st.length) { const i = st.pop(); if (seen[i] || !white(i)) continue; seen[i] = 1; a.data[i * 4 + 3] = 0; const x = i % W, y = (i / W) | 0; if (x) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y) st.push(i - W); if (y < H - 1) st.push(i + W); }
const o = new PNG({ width: 64, height: 64 }); o.data.fill(0);
let feet = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (y * W + x) * 4, d = ((y + 12) * 64 + x + 8) * 4; for (let c = 0; c < 4; c++) o.data[d + c] = a.data[s + c]; if (a.data[s + 3]) feet = Math.max(feet, y + 12); }
// FACE=x0,y0,x1,y1 (64-px coordinates, as in hero-idle-curate): near-white strays in the face take their neighbours' colour
if (process.env.FACE) {
  const [fx0, fy0, fx1, fy1] = process.env.FACE.split(',').map(Number);
  for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) {
    const i = (y * 64 + x) * 4; if (!(o.data[i + 3] && o.data[i] >= 220 && o.data[i + 1] >= 215 && o.data[i + 2] >= 170)) continue; // white or Nieve's cream (226,221,178); skin 241,192,138 and hair 249,227,104 stay
    const count = new Map(); let best = i, bestN = 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const j = ((y + dy) * 64 + x + dx) * 4; const k = o.data.slice(j, j + 4).join(); const n = (count.get(k) ?? 0) + 1; count.set(k, n); if (n > bestN) { bestN = n; best = j; } }
    best = (y * 64 + x + 1) * 4; // the skin right beside it (owner)
    for (let c = 0; c < 4; c++) o.data[i + c] = o.data[best + c];
  }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log('wrote', out, 'feet row', feet, 'background', [...bg].join(' / '));
