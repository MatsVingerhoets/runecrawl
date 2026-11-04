// task-pool-04: KBD still take 2 — the back (leftmost) head is cut at the left edge (owner: "fix its head yourself").
// The canvas grows DX px on the left and the back head gets the middle head's own snout (RD's pixels): the middle head's
// columns 0 … DX-1 from its top outline down, moved by (-DX, -DY) so its column 13 (17 rows tall, rows 76–92) meets the
// cut (column 0, rows 61–76). Only the middle head is copied: per column, from the first opaque row at or below row 76
// that follows a gap (or row 76 itself where the heads touch) down to row 95.
// Usage: node scripts/kbd-head-fix.mjs <in> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out] = process.argv.slice(2);
const DX = 13, DY = 15, TOP = 76, BOTTOM = 95;
const s = PNG.sync.read(fs.readFileSync(src));
const o = new PNG({ width: s.width + DX, height: s.height });
PNG.bitblt(s, o, 0, 0, s.width, s.height, DX, 0);
const op = (x, y) => s.data[(y * s.width + x) * 4 + 3] > 127;
let n = 0;
for (let x = 0; x < DX; x++) {
  let y = TOP;
  if (op(x, y)) { let g = y; while (g <= BOTTOM && op(x, g)) g++; if (g <= BOTTOM && x < 9) y = g; } // skip the back head's jaw above a gap
  while (y <= BOTTOM && !op(x, y)) y++;
  for (; y <= BOTTOM; y++) {
    if (!op(x, y)) continue;
    const i = (y * s.width + x) * 4, d = ((y - DY) * o.width + x) * 4; // dest x = x - DX + DX (shifted canvas)
    s.data.copy(o.data, d, i, i + 4); n++;
  }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${o.width} × ${o.height}; copied ${n} px of the middle head's snout`);
