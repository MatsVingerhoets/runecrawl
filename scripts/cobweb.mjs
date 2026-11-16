// board-ambience-per-theme (owner 2026-11-16: cobwebs "a bit more detailed", "in all corners", "vary per room, semi random"):
// the ToB rooms' corner cobwebs, drawn by rule exactly as in the approved mock (client/public/art/ambience-mock-v3.html):
// threads from the corner, rings between them that sag towards it; the big one (a) has a loose hanging thread in the top
// corners. Two sizes × four corners on 20 × 20 cells, pale thread with per-pixel alpha.
// Usage: node scripts/cobweb.mjs [preview.png] → art/gen/ambience_web_{a,b}_{tl,tr,bl,br}.png
import fs from 'node:fs'; import { PNG } from 'pngjs';
const N = 20, COL = [0xe4, 0xd6, 0xde];
function web(len, rings, loose) {
  const cells = new Map(), put = (x, y, a) => { const k = x + ',' + y; if ((cells.get(k) ?? 0) < a) cells.set(k, a); };
  const line = (a, b, al) => { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]))); for (let i = 0; i <= n; i++) put(Math.round(a[0] + (b[0] - a[0]) * i / (n || 1)), Math.round(a[1] + (b[1] - a[1]) * i / (n || 1)), al); };
  const sp = [[0, len], [20, len - 1], [45, len - 2], [70, len - 1], [90, len]].map(([d, l]) => [Math.cos(d * Math.PI / 180) * l, Math.sin(d * Math.PI / 180) * l]);
  for (const f of rings) for (let i = 0; i < sp.length - 1; i++) { const a = [sp[i][0] * f, sp[i][1] * f], b = [sp[i + 1][0] * f, sp[i + 1][1] * f], m = [(a[0] + b[0]) / 2 * 0.86, (a[1] + b[1]) / 2 * 0.86]; line(a, m, 0.34); line(m, b, 0.34); }
  for (const e of sp) line([0, 0], e, 0.55);
  if (loose) { const f = rings.at(-2) * 0.9; line([sp[2][0] * f, sp[2][1] * f], [sp[2][0] * f, sp[2][1] * f + 7], 0.3); }
  return cells;
}
const out = [];
for (const [v, len, rings] of [['a', 19, [0.28, 0.52, 0.76, 1]], ['b', 12, [0.42, 0.72, 1]]]) for (const c of ['tl', 'tr', 'bl', 'br']) {
  const up = c[0] === 'b', flip = c[1] === 'r', p = new PNG({ width: N, height: N });
  for (const [k, a] of web(len, rings, v === 'a' && !up)) { const [dx, dy] = k.split(',').map(Number), x = flip ? N - 1 - dx : dx, y = up ? N - 1 - dy : dy; if (x < 0 || y < 0 || x >= N || y >= N) continue; p.data.set([...COL, Math.round(a * 255)], (y * N + x) * 4); }
  fs.writeFileSync(`art/gen/ambience_web_${v}_${c}.png`, PNG.sync.write(p)); out.push(p);
}
if (process.argv[2]) { const S = 8, o = new PNG({ width: N * S * 4, height: N * S * 2 }); out.forEach((p, n) => { for (let y = 0; y < N * S; y++) for (let x = 0; x < N * S; x++) { const i = ((y / S | 0) * N + (x / S | 0)) * 4, j = ((y + (n >> 2) * N * S) * o.width + (n % 4) * N * S + x) * 4, a = p.data[i + 3] / 255; for (let c = 0; c < 3; c++) o.data[j + c] = [0x4a, 0x24, 0x20][c] * (1 - a) + p.data[i + c] * a; o.data[j + 3] = 255; } }); fs.writeFileSync(process.argv[2], PNG.sync.write(o)); }
