// task-pool-04 (.claude/skills/room-boss-sprite): gives a room-boss prop (Zulrah's swamp puddle) the bold dark outline the
// other sprites have (owner 2026-11-03: "it needs an outline like the other sprites") — a 1-px ring on every transparent
// pixel that touches the shape side-on (no corner pixels, so the ring stays a clean line), in the boss's own outline
// colour. Pads the canvas 1 px all round so the ring fits. Only adds outline pixels; the shape itself is untouched.
// Usage: node scripts/room-boss-outline.mjs <in.png> <out.png> [hex=040402]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, hex = '040402'] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src));
const o = new PNG({ width: s.width + 2, height: s.height + 2 });
for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) o.data.set(s.data.subarray((y * s.width + x) * 4, (y * s.width + x) * 4 + 4), ((y + 1) * o.width + x + 1) * 4);
const op = (x, y) => x >= 0 && y >= 0 && x < o.width && y < o.height && o.data[(y * o.width + x) * 4 + 3] > 0;
const ring = [];
for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) if (!op(x, y) && (op(x + 1, y) || op(x - 1, y) || op(x, y + 1) || op(x, y - 1))) ring.push([x, y]);
const c = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
for (const [x, y] of ring) o.data.set([...c, 255], (y * o.width + x) * 4);
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${o.width} × ${o.height}; ${ring.length} outline px`);
