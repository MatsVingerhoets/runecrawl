// board-hd-06: cuts the rope out of the RD room concept (PROMPTS row 75) as RD drew it → art/gen/candidates/entrance-rope-cut1.png (59 × 125, its spot in the concept at (55, 3)). node scripts/entrance-rope-cut.mjs
// cut the rope out of the RD concept: core = light pixels with outline on both sides along an axis within 2 px; + its outline
import fs from 'node:fs'; import { PNG } from '/home/developer/runecrawl/node_modules/pngjs/lib/png.js';
// env IN / OUT / REGION=x0,y0,x1,y1 cut another RD image the same way (default: the concept)
const c = PNG.sync.read(fs.readFileSync(process.env.IN ?? '/home/developer/runecrawl/art/gen/candidates/entrance-shaft-concept1-0.png'));
const W = c.width, [X0, Y0, X1, Y1] = (process.env.REGION ?? '40,0,128,132').split(',').map(Number);
const rgb = (x, y) => { const i = (y * W + x) * 4; return [c.data[i], c.data[i + 1], c.data[i + 2]]; };
const lum = (x, y) => { const [r, g, b] = rgb(x, y); return r + g + b; };
const dark = (x, y) => lum(x, y) < +(process.env.DARK ?? 0x3e + 0x2c + 0x1e + 1); // 2d2016 / 3e2c1e (env DARK: a lighter outline)
const core = new Set();
for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
  if (dark(x, y)) continue;
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    let a = 0, b = 0;
    for (let k = 1; k <= 3 && !a; k++) if (dark(x - dx * k, y - dy * k)) a = k;
    for (let k = 1; k <= 3 && !b; k++) if (dark(x + dx * k, y + dy * k)) b = k;
    if (a && b && a + b <= 4) { core.add(`${x},${y}`); break; }
  }
}
const out = new Set(core);
for (const k of core) { const [x, y] = k.split(',').map(Number); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dark(x + dx, y + dy)) out.add(`${x + dx},${y + dy}`); }
const o = new PNG({ width: X1 - X0, height: Y1 - Y0 });
for (const k of out) { const [x, y] = k.split(',').map(Number); const [r, g, b] = rgb(x, y); const i = ((y - Y0) * o.width + x - X0) * 4; o.data[i] = r; o.data[i + 1] = g; o.data[i + 2] = b; o.data[i + 3] = 255; }
fs.writeFileSync('/tmp/ent/rope-cut.png', PNG.sync.write(o));
const S = 6, v = new PNG({ width: o.width * S, height: o.height * S });
for (let y = 0; y < v.height; y++) for (let x = 0; x < v.width; x++) { const s = ((y / S | 0) * o.width + (x / S | 0)) * 4, d = (y * v.width + x) * 4; const a = o.data[s + 3]; v.data[d] = a ? o.data[s] : 0x40; v.data[d + 1] = a ? o.data[s + 1] : 0x60; v.data[d + 2] = a ? o.data[s + 2] : 0x40; v.data[d + 3] = 255; }
fs.writeFileSync('/tmp/ent/rope-cut-6x.png', PNG.sync.write(v));
console.log(out.size, 'px');
// keep the largest 8-connected piece (the rope); stray wall / crack bits go
const seen = new Set(); let best = [];
for (const k of out) { if (seen.has(k)) continue; const comp = [], st = [k]; seen.add(k);
  while (st.length) { const q = st.pop(); comp.push(q); const [x, y] = q.split(',').map(Number); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = `${x + dx},${y + dy}`; if (out.has(n) && !seen.has(n)) { seen.add(n); st.push(n); } } }
  if (comp.length > best.length) best = comp; }
let x0 = 999, y0 = 999, x1 = 0, y1 = 0; for (const k of best) { const [x, y] = k.split(',').map(Number); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
const r = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
for (const k of best) { const [x, y] = k.split(',').map(Number); const [R, G, B] = rgb(x, y); const i = ((y - y0) * r.width + x - x0) * 4; r.data[i] = R; r.data[i + 1] = G; r.data[i + 2] = B; r.data[i + 3] = 255; }
fs.writeFileSync(process.env.OUT ?? '/home/developer/runecrawl/art/gen/candidates/entrance-rope-cut1.png', PNG.sync.write(r));
console.log('rope', r.width, 'x', r.height, 'at', x0, y0, best.length, 'px');
