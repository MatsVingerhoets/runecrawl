// task-pool-04 (.claude/skills/room-boss-sprite): one reference sheet for a two-boss room the owner wants shown together
// (Royal Titans, owner 2026-11-06: "i want both to show"). The wiki's page image is a battle scene, so the sheet is the two
// bosses' own renders side by side: each trimmed to its subject, the right one scaled (bilinear) to the left one's height
// so they read as the same size, a gap between them, transparent background. The renders are not pixelated or downscaled.
// Usage: node scripts/room-boss-pair-ref.mjs <left.png> <right.png> <out.png> [gap px = 120]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [a, b, out, gapArg] = process.argv.slice(2);
const gap = +(gapArg ?? 120);
const trim = (p) => {
  let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) if (p.data[(y * p.width + x) * 4 + 3] > 16) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { p, x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
};
const L = trim(PNG.sync.read(fs.readFileSync(a))), R = trim(PNG.sync.read(fs.readFileSync(b)));
const s = L.h / R.h, rw = Math.round(R.w * s), H = L.h;
const o = new PNG({ width: L.w + gap + rw, height: H });
for (let y = 0; y < L.h; y++) L.p.data.copy(o.data, (y * o.width) * 4, ((L.y0 + y) * L.p.width + L.x0) * 4, ((L.y0 + y) * L.p.width + L.x0 + L.w) * 4);
const px = (x, y) => { x = Math.min(R.w - 1, Math.max(0, x)); y = Math.min(R.h - 1, Math.max(0, y)); return ((R.y0 + y) * R.p.width + R.x0 + x) * 4; };
for (let y = 0; y < H; y++) for (let x = 0; x < rw; x++) {
  const fx = (x + 0.5) / s - 0.5, fy = (y + 0.5) / s - 0.5, ix = Math.floor(fx), iy = Math.floor(fy), dx = fx - ix, dy = fy - iy;
  const q = [[px(ix, iy), (1 - dx) * (1 - dy)], [px(ix + 1, iy), dx * (1 - dy)], [px(ix, iy + 1), (1 - dx) * dy], [px(ix + 1, iy + 1), dx * dy]];
  const oi = (y * o.width + L.w + gap + x) * 4;
  let al = 0; for (const [i, w] of q) al += R.p.data[i + 3] * w;
  for (let c = 0; c < 3; c++) { let v = 0; for (const [i, w] of q) v += R.p.data[i + c] * R.p.data[i + 3] * w; o.data[oi + c] = al ? Math.round(v / al) : 0; }
  o.data[oi + 3] = Math.round(al);
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${out}: ${o.width} × ${o.height} (left ${L.w} × ${L.h}, right ${R.w} × ${R.h} → ${rw} × ${H})`);
