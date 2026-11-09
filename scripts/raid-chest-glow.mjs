// task-pool-04 (owner 2026-11-09: raid-purple rooms show the raid's reward chest "with purple glow"): a scripted glow around a
// still chest — 5 rings of purple just outside its outline, brightest at the edge, pulsing slowly (one loop = frames / fps s).
// The chest itself is never touched; only transparent pixels around it get the glow.
// Usage: node scripts/raid-chest-glow.mjs <still.png> <out-sheet.png> [frames=12]  → a strip of frames, each the still + 5 px
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out, n = '12'] = process.argv.slice(2);
const N = Number(n), PAD = 5; // v1 (3 px) read as a thin outline, not a glow
const src = PNG.sync.read(fs.readFileSync(inp));
const W = src.width + PAD * 2, H = src.height + PAD * 2;
const solid = new Uint8Array(W * H);
for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) if (src.data[(y * src.width + x) * 4 + 3] > 0) solid[(y + PAD) * W + x + PAD] = 1;
// only the outside glows: empty pixels reachable from the frame edge (holes inside the chest, e.g. the ToB arches, stay clear)
const outside = new Uint8Array(W * H), stack = [];
for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
while (stack.length) {
  const i = stack.pop();
  if (outside[i] || solid[i]) continue;
  outside[i] = 1;
  const x = i % W, y = (i / W) | 0;
  if (x > 0) stack.push(i - 1); if (x < W - 1) stack.push(i + 1); if (y > 0) stack.push(i - W); if (y < H - 1) stack.push(i + W);
}
// ring distance (1–PAD, chessboard) of every outside pixel to the chest
const ring = new Uint8Array(W * H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (solid[y * W + x] || !outside[y * W + x]) continue;
  let best = 0;
  for (let dy = -PAD; dy <= PAD; dy++) for (let dx = -PAD; dx <= PAD; dx++) {
    const xx = x + dx, yy = y + dy;
    if (xx < 0 || yy < 0 || xx >= W || yy >= H || !solid[yy * W + xx]) continue;
    const d = Math.max(Math.abs(dx), Math.abs(dy));
    if (!best || d < best) best = d;
  }
  ring[y * W + x] = best;
}
// the OSRS purple loot glow: bright magenta at the edge, deeper violet outward
const COL = [null, [240, 120, 255], [222, 64, 245], [190, 44, 230], [150, 30, 200], [110, 24, 160]];
const sheet = new PNG({ width: W * N, height: H });
for (let f = 0; f < N; f++) {
  const t = 0.5 - 0.5 * Math.cos((2 * Math.PI * f) / N); // 0 → 1 → 0, eased
  const A = [0, 0.75 + 0.25 * t, 0.6 + 0.3 * t, 0.4 + 0.35 * t, 0.2 + 0.35 * t, 0.05 + 0.3 * t];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const di = (y * W * N + f * W + x) * 4, r = ring[y * W + x];
    if (solid[y * W + x]) {
      const si = ((y - PAD) * src.width + x - PAD) * 4;
      for (let c = 0; c < 4; c++) sheet.data[di + c] = src.data[si + c];
    } else if (r) {
      const [cr, cg, cb] = COL[r];
      sheet.data[di] = cr; sheet.data[di + 1] = cg; sheet.data[di + 2] = cb; sheet.data[di + 3] = Math.round(255 * A[r]);
    }
  }
}
fs.writeFileSync(out, PNG.sync.write(sheet));
console.log(`${out}: ${N} frames of ${W} × ${H}`);
