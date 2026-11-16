// board-ambience-per-theme (owner 2026-11-16: "try option A"): RD's cobweb take on a real ToB room (PROMPTS 294) → four corner
// webs cut out of it. A web pixel = clearly brighter than the same pixel of the room RD was given. Each corner keeps the web
// pixels of its 60 × 60 box that hang together with the corner itself (the long threads RD ran along the walls end at the box).
// Writes <out>-{tl,tr,bl,br}.png: RD's pixels on the room's dark floor colour (for RD's k_centroid resize) + <out>-…-mask.png.
// Usage: node scripts/cobweb-rd-cut.mjs <room-in.png> <take.png> <out-prefix>
import fs from 'node:fs'; import { PNG } from 'pngjs';
const [,, inP, takeP, out] = process.argv, a = PNG.sync.read(fs.readFileSync(inP)), b = PNG.sync.read(fs.readFileSync(takeP)), W = 160, B = 60;
const lum = (p, i) => 0.3 * p.data[i] + 0.59 * p.data[i + 1] + 0.11 * p.data[i + 2];
const web = new Uint8Array(W * W); for (let i = 0; i < W * W; i++) web[i] = lum(b, i * 4) - lum(a, i * 4) > 28 ? 1 : 0;
const BG = [0x3a, 0x1d, 0x17];
for (const [name, x0, y0] of [['tl', 12, 20], ['tr', 148 - B, 20], ['bl', 12, 148 - B], ['br', 148 - B, 148 - B]]) {
  const seen = new Uint8Array(B * B), at = (x, y) => web[(y0 + y) * W + x0 + x];
  const cx = name[1] === 'l' ? 4 : B - 5, cy = name[0] === 't' ? 4 : B - 5, st = [];
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) if (at(x, y) && Math.hypot(x - cx, y - cy) < 14) { seen[y * B + x] = 1; st.push([x, y]); }
  while (st.length) { const [x, y] = st.pop(); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= B || v >= B || seen[v * B + u] || !at(u, v)) continue; seen[v * B + u] = 1; st.push([u, v]); } }
  const img = new PNG({ width: B, height: B }), mask = new PNG({ width: B, height: B }); let n = 0;
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) { const j = (y * B + x) * 4, i = ((y0 + y) * W + x0 + x) * 4, on = seen[y * B + x]; n += on;
    img.data.set(on ? [b.data[i], b.data[i + 1], b.data[i + 2], 255] : [...BG, 255], j); mask.data.set(on ? [255, 255, 255, 255] : [0, 0, 0, 255], j); }
  fs.writeFileSync(`${out}-${name}.png`, PNG.sync.write(img)); fs.writeFileSync(`${out}-${name}-mask.png`, PNG.sync.write(mask)); console.log(name, n, 'web px');
}
