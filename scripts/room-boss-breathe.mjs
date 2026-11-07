// task-pool-04 (.claude/skills/room-boss-sprite): an idle built from the approved still's own pixels. RD's idles of Araxxor
// redraw the sprite at a smaller size (still 99 × 59 → frames 96 × 57), which reshuffles every pixel of its thin legs each
// frame (owner 2026-11-05: "its like a discoball XD … make them still from the original image"). Here every frame is the
// still, with RD's motion copied: the body (inside <polygon>) moves down by that frame's offset — RD's own, measured from
// its take — and the shift fades out over <falloff> px from the body, so the legs bend a little and their tips stay planted.
// Each output pixel is a still pixel (nearest, vertical only): no new colours, no resampling.
// DOWN=1 (Doom of Mokhaiotl, owner 2026-11-07: "the shield stretches"): the shift fades only DOWNWARD from the body (the
// legs under it), never sideways — parts beside the body (Doom's two shields) stay rigid.
// Usage: [DOWN=1] node scripts/room-boss-breathe.mjs <still.png> <out-sheet.png> <cols> <offsets d1,d2,…> <falloff> <x,y x,y …>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out, colsArg, offArg, fallArg, ...pts] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), W = s.width, H = s.height, cols = +colsArg, fall = +fallArg;
const offs = offArg.split(',').map(Number), n = offs.length, rows = Math.ceil(n / cols);
const poly = pts.map((p) => p.split(',').map(Number));
const inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const segDist = (x, y, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - t * dx, y - ay - t * dy); };
const weight = new Float32Array(W * H); // 1 in the body, fading to 0 at <falloff> px out
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (inside(x, y)) { weight[y * W + x] = 1; continue; }
  if (process.env.DOWN) {
    let b = -1; for (let yy = y - 1; yy >= 0; yy--) if (inside(x, yy)) { b = yy; break; }
    weight[y * W + x] = b < 0 ? 0 : Math.max(0, 1 - (y - b) / fall);
    continue;
  }
  let d = Infinity; for (let i = 0; i < poly.length; i++) d = Math.min(d, segDist(x, y, poly[i], poly[(i + 1) % poly.length]));
  weight[y * W + x] = Math.max(0, 1 - d / fall);
}
const o = new PNG({ width: W * cols, height: H * rows });
for (let f = 0; f < n; f++) {
  const ox = (f % cols) * W, oy = Math.floor(f / cols) * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // inverse map: this pixel shows the still pixel `shift` rows above it; the shift is the weight where that pixel came from
    let sy = y;
    for (let k = 0; k < 3; k++) sy = Math.min(H - 1, Math.max(0, y - Math.round(offs[f] * weight[Math.min(H - 1, Math.max(0, sy)) * W + x])));
    if (sy < 0 || sy >= H) continue;
    s.data.copy(o.data, ((oy + y) * o.width + ox + x) * 4, (sy * W + x) * 4, (sy * W + x) * 4 + 4);
  }
  console.log(`frame ${f + 1}: body ${offs[f]} px down`);
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${n} frames of ${W} × ${H} (${cols} columns) → ${out}`);
