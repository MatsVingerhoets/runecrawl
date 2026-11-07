// task-pool-04 (.claude/skills/room-boss-sprite): an idle built from the approved still where whole parts move as SOLID
// pieces, each by RD's own measured per-frame offset. Doom of Mokhaiotl (owner 2026-11-07: "make sure the shield does mouth
// does not move, the shield itself is allowed to move"): RD's idle takes 1–2 redrew the shields' carved mouths every frame,
// so here each shield and the demon are cut from the still and shifted up / down without any redraw — the mouths keep
// every pixel. A pixel belongs to the first part whose polygon holds it, else to the last part (`rest`). Parts are drawn
// in the order given (later ones on top); spots a part moved away from stay empty.
// Usage: node scripts/room-boss-rigid-parts.mjs <still.png> <out-sheet.png> <cols> "<d1,d2,…>@<x,y x,y …>" … "<d1,…>@rest"
//   offsets: rows, negative = up
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out, colsArg, ...specs] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), W = s.width, H = s.height, cols = +colsArg;
const parts = specs.map((sp) => {
  const [offs, shape] = sp.split('@');
  return { offs: offs.split(',').map(Number), poly: shape === 'rest' ? null : shape.trim().split(/\s+/).map((p) => p.split(',').map(Number)) };
});
const n = parts[0].offs.length, rows = Math.ceil(n / cols);
const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const owner = new Int8Array(W * H).fill(parts.length - 1);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const k = parts.findIndex((p) => p.poly && inside(p.poly, x + 0.5, y + 0.5));
  if (k >= 0) owner[y * W + x] = k;
}
const o = new PNG({ width: W * cols, height: H * rows });
for (let f = 0; f < n; f++) {
  const ox = (f % cols) * W, oy = Math.floor(f / cols) * H;
  parts.forEach((p, k) => {
    const d = p.offs[f];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const si = (y * W + x) * 4;
      if (owner[y * W + x] !== k || s.data[si + 3] === 0) continue;
      const ty = y + d;
      if (ty < 0 || ty >= H) continue;
      s.data.copy(o.data, ((oy + ty) * o.width + ox + x) * 4, si, si + 4);
    }
  });
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${n} frames of ${W} × ${H} (${cols} columns), ${parts.length} parts → ${out}`);
