// board-hd-06: cut the RD rope (PROMPTS row 78) off its floor by palette: the rope is the outline #1e1610 + the hemp
// tones (#6b4a2a and up); the floor is #4c3524–#644630 with #2d2016 / #3e2c1e mortar. Largest 8-connected piece.
// env IN / OUT / REGION=x0,y0,x1,y1
import fs from 'node:fs'; import { PNG } from 'pngjs';
const c = PNG.sync.read(fs.readFileSync(process.env.IN)), W = c.width;
const [X0, Y0, X1, Y1] = (process.env.REGION ?? `0,0,${W},${c.height}`).split(',').map(Number);
const FLOOR = new Set(['2d2016', '3e2c1e', '4c3524', '5a3f2b', '644630']);
const hex = (x, y) => { const i = (y * W + x) * 4; return [0, 1, 2].map((j) => c.data[i + j].toString(16).padStart(2, '0')).join(''); };
const rope = new Set(); for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (!FLOOR.has(hex(x, y))) rope.add(`${x},${y}`);
const seen = new Set(); let best = [];
for (const k of rope) { if (seen.has(k)) continue; const comp = [], st = [k]; seen.add(k);
  while (st.length) { const q = st.pop(); comp.push(q); const [x, y] = q.split(',').map(Number); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const n = `${x + dx},${y + dy}`; if (rope.has(n) && !seen.has(n)) { seen.add(n); st.push(n); } } }
  if (comp.length > best.length) best = comp; }
let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; for (const k of best) { const [x, y] = k.split(',').map(Number); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
const r = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
for (const k of best) { const [x, y] = k.split(',').map(Number); const s = (y * W + x) * 4, d = ((y - y0) * r.width + x - x0) * 4; for (let j = 0; j < 3; j++) r.data[d + j] = c.data[s + j]; r.data[d + 3] = 255; }
fs.writeFileSync(process.env.OUT, PNG.sync.write(r)); console.log('rope', r.width, 'x', r.height, 'at', x0, y0, best.length, 'px');
