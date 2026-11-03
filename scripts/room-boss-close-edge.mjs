// task-pool-04 (.claude/skills/room-boss-sprite): an RD still that touches the canvas edge (Graardor take 1: his left fist
// and arm band cut flat at the left edge, no outline there) → pads the canvas 1 px all round and closes every cut with the
// sprite's own outline colour: one dark pixel beside each edge pixel that is not already outline. Only adds outline; the
// sprite itself is untouched, nothing is redrawn.
// Usage: node scripts/room-boss-close-edge.mjs <in.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), W = s.width, H = s.height;
const o = new PNG({ width: W + 2, height: H + 2 });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o.data.set(s.data.subarray((y * W + x) * 4, (y * W + x) * 4 + 4), ((y + 1) * o.width + x + 1) * 4);
const dark = (i) => s.data[i + 3] && s.data[i] + s.data[i + 1] + s.data[i + 2] < 40; // the RD outline (#000000 … #050403)
let n = 0;
const close = (sx, sy, ox, oy) => { const i = (sy * W + sx) * 4; if (s.data[i + 3] && !dark(i)) { o.data.set([1, 1, 0, 255], (oy * o.width + ox) * 4); n++; } };
for (let y = 0; y < H; y++) { close(0, y, 0, y + 1); close(W - 1, y, W + 1, y + 1); }
for (let x = 0; x < W; x++) { close(x, 0, x + 1, 0); close(x, H - 1, x + 1, H + 1); }
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${o.width} × ${o.height}; closed ${n} cut edge px`);
