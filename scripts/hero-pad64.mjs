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
const bg = new Set([...edge].filter(([, n]) => n >= 8).map(([k]) => k));
const white = (i) => (a.data[i * 4] >= 245 && a.data[i * 4 + 1] >= 245 && a.data[i * 4 + 2] >= 245) || bg.has(key(i));
const seen = new Uint8Array(W * H), st = [];
for (let x = 0; x < W; x++) st.push(x, (H - 1) * W + x);
for (let y = 0; y < H; y++) st.push(y * W, y * W + W - 1);
while (st.length) { const i = st.pop(); if (seen[i] || !white(i)) continue; seen[i] = 1; a.data[i * 4 + 3] = 0; const x = i % W, y = (i / W) | 0; if (x) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y) st.push(i - W); if (y < H - 1) st.push(i + W); }
const o = new PNG({ width: 64, height: 64 }); o.data.fill(0);
let feet = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const s = (y * W + x) * 4, d = ((y + 12) * 64 + x + 8) * 4; for (let c = 0; c < 4; c++) o.data[d + c] = a.data[s + c]; if (a.data[s + 3]) feet = Math.max(feet, y + 12); }
fs.writeFileSync(out, PNG.sync.write(o));
console.log('wrote', out, 'feet row', feet, 'background', [...bg].join(' / '));
