// task-pool-04: the input for a room boss's RD idle — the approved still trimmed to its content and padded 12 px on every
// side (sprites touching the canvas edge animate badly), plus a palette strip of the still's own colours (RD keeps to it).
// No scaling. Usage: node scripts/room-boss-anim-in.mjs <still.png> <out-prefix>
// → <out-prefix>-anim-in.png, <out-prefix>-anim-palette.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out] = process.argv.slice(2);
const PAD = 12;
const s = PNG.sync.read(fs.readFileSync(src));
let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
const cols = new Map();
for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) {
  const i = (y * s.width + x) * 4;
  if (!s.data[i + 3]) continue;
  x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  cols.set(s.data.readUInt32BE(i) | 0xff, true);
}
const w = x1 - x0 + 1, h = y1 - y0 + 1;
const o = new PNG({ width: w + 2 * PAD, height: h + 2 * PAD });
PNG.bitblt(s, o, x0, y0, w, h, PAD, PAD);
fs.writeFileSync(`${out}-anim-in.png`, PNG.sync.write(o));
const pal = new PNG({ width: cols.size, height: 1 });
[...cols.keys()].forEach((c, k) => pal.data.writeUInt32BE(c >>> 0, k * 4));
fs.writeFileSync(`${out}-anim-palette.png`, PNG.sync.write(pal));
console.log(`content ${w} × ${h} at (${x0}, ${y0}) → ${o.width} × ${o.height}, sprite at (${PAD}, ${PAD}); ${cols.size} colours`);
