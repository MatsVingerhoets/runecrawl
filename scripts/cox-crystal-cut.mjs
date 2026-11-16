// board-ambience-per-theme (owner 2026-11-16: the crystals "need to be more clusters and they need something to hold on to"):
// the two crystal clusters on rock bases that RD drew in the approved Olm cave (boss_cox_cave, left side) cut out whole —
// crystal = green-dominant or lit pixels, rock = lighter than the floor; the largest connected piece of each box, holes filled,
// plus RD's own dark outline ring. Usage: node scripts/cox-crystal-cut.mjs <out-prefix> → <prefix>-1.png, -2.png (transparent)
import fs from 'node:fs'; import { PNG } from 'pngjs';
const s = PNG.sync.read(fs.readFileSync('art/gen/boss_cox_cave.png')), out = process.argv[2];
const px = (x, y) => { const i = (y * s.width + x) * 4; return [s.data[i], s.data[i + 1], s.data[i + 2]]; };
[[24, 84, 56, 77], [24, 165, 56, 73]].forEach(([x0, y0, w, h], n) => {
  const on = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, g, b] = px(x0 + x, y0 + y), lum = 0.3 * r + 0.59 * g + 0.11 * b; on[y * w + x] = (g > r + 18 && g > 70) || lum >= 55 ? 1 : 0; }
  // RD's dark outlines split the crystals from their rock: connect through a 1-px dilation, keep only real pixels
  const dil = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let a = 0; for (let dy = -1; dy <= 1 && !a; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < w && v < h && on[v * w + u]) { a = 1; break; } } dil[y * w + x] = a; }
  // largest 4-connected component
  const id = new Int32Array(w * h).fill(-1); let best = -1, bn = 0, k = 0;
  for (let i = 0; i < w * h; i++) { if (!dil[i] || id[i] >= 0) continue; let c = 0; const st = [i]; id[i] = k; while (st.length) { const p = st.pop(); c++; const x = p % w, y = (p / w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= w || v >= h) continue; const q = v * w + u; if (dil[q] && id[q] < 0) { id[q] = k; st.push(q); } } } if (c > bn) { bn = c; best = k; } k++; }
  const m = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) m[i] = id[i] === best && on[i] ? 1 : 0;
  // fill holes: everything not reachable from the box edge through non-mask pixels
  const outside = new Uint8Array(w * h), st = []; for (let x = 0; x < w; x++) { st.push(x, (h - 1) * w + x); } for (let y = 0; y < h; y++) { st.push(y * w, y * w + w - 1); }
  while (st.length) { const p = st.pop(); if (m[p] || outside[p]) continue; outside[p] = 1; const x = p % w, y = (p / w) | 0; if (x > 0) st.push(p - 1); if (x < w - 1) st.push(p + 1); if (y > 0) st.push(p - w); if (y < h - 1) st.push(p + w); }
  for (let i = 0; i < w * h; i++) if (!outside[i]) m[i] = 1;
  // RD's dark outline: dark pixels touching the shape
  const ring = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (m[y * w + x]) continue; const [r, g, b] = px(x0 + x, y0 + y); if (0.3 * r + 0.59 * g + 0.11 * b > 40) continue; if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => m[(y + dy) * w + x + dx])) ring[y * w + x] = 1; }
  const p = new PNG({ width: w, height: h }); let c = 0;
  for (let i = 0; i < w * h; i++) if (m[i] || ring[i]) { const [r, g, b] = px(x0 + (i % w), y0 + ((i / w) | 0)); p.data.set([r, g, b, 255], i * 4); c++; }
  fs.writeFileSync(`${out}-${n + 1}.png`, PNG.sync.write(p)); console.log(n + 1, c, 'px');
});
