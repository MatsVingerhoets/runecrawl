// task-pool-04: KBD idle take 2, RD's own tail motion kept (owner 2026-11-04: "keep the old animation but improve it … in
// one frame his end tail splits in two, this cannot happen and like with cerberus it seems like it glitches when it reaches
// the end frame"). (1) Frame 7: the bottom of the tail's U pokes one column left of the shaft (x 97, rows 61–63) and reads as
// a second prong → those pixels go, the shaft's left edge (x 98) takes the outline. (2) Frame 8 curls the tail down into a
// loop no other frame has, and the forward-and-back loop turned on it → it is dropped: 1 … 7, 6 … 2 = 12 frames, 2 columns.
// Usage: node scripts/kbd-idle-take2-fix.mjs <rd sheet> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out] = process.argv.slice(2);
const FW = 120, FH = 80, s = PNG.sync.read(fs.readFileSync(src)), C = s.width / FW;
const at = (f, x, y) => ((Math.floor(f / C) * FH + y) * s.width + (f % C) * FW + x) * 4;
for (const y of [61, 62, 63]) { s.data.fill(0, at(6, 97, y), at(6, 97, y) + 4); s.data.set([0, 0, 0, 255], at(6, 98, y)); }
const order = [0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];
const o = new PNG({ width: 2 * FW, height: (order.length / 2) * FH });
order.forEach((f, i) => PNG.bitblt(s, o, (f % C) * FW, Math.floor(f / C) * FH, FW, FH, (i % 2) * FW, Math.floor(i / 2) * FH));
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${order.length} frames: ${order.map((f) => f + 1).join(' ')}`);
