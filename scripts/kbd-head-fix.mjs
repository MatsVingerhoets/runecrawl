// task-pool-04: KBD still take 2 — the back (leftmost) head is cut at the left edge (owner: "fix its head yourself").
// The canvas grows DX px on the left and the back head gets the middle head's own snout (RD's pixels): the middle head's
// columns 0 … DX-1 from its top outline down, moved by (-DX, -DY) so its column 13 (17 rows tall, rows 76–92) meets the
// cut (column 0, rows 61–76). Only the middle head is copied: per column, from the first opaque row at or below row 76
// that follows a gap (or row 76 itself where the heads touch) down to row 95.
// SHIFT (owner 2026-11-04: "move the whole snout like 3 pixels to the right so that gap is fixed"): the snout sits SHIFT px
// further right, over the cut head's first SHIFT columns, and the canvas grows DX - SHIFT.
// Usage: node scripts/kbd-head-fix.mjs <in> <out> [shift=3]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, shift = '3'] = process.argv.slice(2);
const DX = 13, DY = 15, TOP = 76, BOTTOM = 95, SHIFT = +shift, GROW = DX - SHIFT;
const s = PNG.sync.read(fs.readFileSync(src));
const o = new PNG({ width: s.width + GROW, height: s.height });
PNG.bitblt(s, o, 0, 0, s.width, s.height, GROW, 0);
const op = (x, y) => s.data[(y * s.width + x) * 4 + 3] > 127;
let n = 0;
for (let x = 0; x < DX; x++) {
  let y = TOP;
  if (op(x, y)) { let g = y; while (g <= BOTTOM && op(x, g)) g++; if (g <= BOTTOM && x < 9) y = g; } // skip the back head's jaw above a gap
  while (y <= BOTTOM && !op(x, y)) y++;
  for (; y <= BOTTOM; y++) {
    if (!op(x, y)) continue;
    const i = (y * s.width + x) * 4, d = ((y - DY) * o.width + x) * 4; // dest x = (x - DX + SHIFT) + GROW = x
    s.data.copy(o.data, d, i, i + 4); n++;
  }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${o.width} × ${o.height}; copied ${n} px of the middle head's snout`);
