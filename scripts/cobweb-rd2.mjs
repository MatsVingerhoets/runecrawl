// board-ambience-per-theme (owner 2026-11-16: "can you retry with rd and ask for them to be smaller"): RD's second cobweb take
// (PROMPTS 295) drew small webs but repainted the floor, so a web pixel is found by its colour, not by a diff: grey (hardly any
// red cast) and lighter than the floor. Each corner keeps the grey pixels within 32 px of the floor corner that hang together
// with the corner — the web whole, as RD drew it (the faint long threads along the walls end at the cell). Big (a) = the whole
// web; small (b) = its 15 px nearest the corner. RD's pixels, not resampled.
// Usage: node scripts/cobweb-rd2.mjs <take.png> [preview.png] → art/gen/ambience_web_{a,b}_{tl,tr,bl,br}.png (32 × 32)
import fs from 'node:fs'; import { PNG } from 'pngjs';
const [,, takeP, preview] = process.argv, t = PNG.sync.read(fs.readFileSync(takeP)), W = 160, N = 32, F = { x: 16, y: 24, w: 128, h: 120 }, out = [];
const isWeb = (i) => { const r = t.data[i], g = t.data[i + 1], b = t.data[i + 2]; return r - b < 38 && 0.3 * r + 0.59 * g + 0.11 * b > 78; };
for (const [v, R] of [['a', 32], ['b', 15]]) for (const c of ['tl', 'tr', 'bl', 'br']) {
  const left = c[1] === 'l', top = c[0] === 't', x0 = left ? F.x : F.x + F.w - N, y0 = top ? F.y : F.y + F.h - N;
  const at = (x, y) => isWeb(((y0 + y) * W + x0 + x) * 4), d = (x, y) => Math.hypot(left ? x : N - 1 - x, top ? y : N - 1 - y);
  const seen = new Uint8Array(N * N), st = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (at(x, y) && d(x, y) < 9) { seen[y * N + x] = 1; st.push([x, y]); }
  while (st.length) { const [x, y] = st.pop(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const u = x + dx, w = y + dy; if (u < 0 || w < 0 || u >= N || w >= N || seen[w * N + u] || !at(u, w)) continue; seen[w * N + u] = 1; st.push([u, w]); } }
  const p = new PNG({ width: N, height: N }); let n = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (!seen[y * N + x] || d(x, y) > R) continue; const i = ((y0 + y) * W + x0 + x) * 4; p.data.set([t.data[i], t.data[i + 1], t.data[i + 2], 255], (y * N + x) * 4); n++; }
  fs.writeFileSync(`art/gen/ambience_web_${v}_${c}.png`, PNG.sync.write(p)); out.push(p); console.log(v, c, n, 'px');
}
if (preview) { const S = 6, o = new PNG({ width: N * S * 4, height: N * S * 2 }); out.forEach((p, n) => { for (let y = 0; y < N * S; y++) for (let x = 0; x < N * S; x++) { const i = ((y / S | 0) * N + (x / S | 0)) * 4, j = ((y + (n >> 2) * N * S) * o.width + (n % 4) * N * S + x) * 4, a = p.data[i + 3] / 255; for (let k = 0; k < 3; k++) o.data[j + k] = [0x4a, 0x24, 0x20][k] * (1 - a) + p.data[i + k] * a; o.data[j + 3] = 255; } }); fs.writeFileSync(preview, PNG.sync.write(o)); }
