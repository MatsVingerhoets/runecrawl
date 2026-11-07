// task-pool-04 (.claude/skills/room-boss-sprite): a room whose bosses stand side by side in one sprite (the three Moons of
// Peril, owner 2026-11-07: "move them closer, they are allowed to overlap a bit. if you send these to rd send them apart so
// it does not fuck stuff up"). RD draws / animates the figures apart; this packs them closer afterwards. Each 8-connected
// shape of a frame belongs to the figure whose zone holds its centre column — zones split at CUTS (env, comma-separated
// columns), by default at the middle of the empty column gaps over ALL frames. In the RD idle a blade and the next moon's
// club share columns in frames 4–5 without touching, so the shapes keep them apart where columns cannot. Each later
// figure is moved left so it overlaps the one before by <overlap> px (by the figures' extents over all frames) and drawn
// over it (left to right, later on top). Pixels are moved, never redrawn. A single still (fw/fh = its size) or an idle sheet.
// Usage: [CUTS=57,110] [SHIFTS=14,28] node scripts/room-boss-pack-figures.mjs <in.png> <fw> <fh> <overlap px> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, ovArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, ov = +ovArg;
const cols = s.width / fw, n = cols * (s.height / fh);
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const used = [];
for (let x = 0; x < fw; x++) { let a = 0; for (let f = 0; f < n && !a; f++) for (let y = 0; y < fh; y++) if (s.data[at(f, x, y) + 3]) { a = 1; break; } used.push(a); }
const runs = []; let st = -1;
used.forEach((v, x) => { if (v && st < 0) st = x; if (!v && st >= 0) { runs.push([st, x - 1]); st = -1; } });
if (st >= 0) runs.push([st, fw - 1]);
const cuts = process.env.CUTS ? process.env.CUTS.split(',').map(Number) : runs.slice(1).map(([x0], k) => Math.floor((runs[k][1] + x0) / 2));
const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
const fig = [], ext = cuts.concat(0).map(() => [1e9, -1]);
for (let f = 0; f < n; f++) {
  const lab = new Int8Array(fw * fh).fill(-1);
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (lab[y * fw + x] >= 0 || !s.data[at(f, x, y) + 3]) continue;
    const shape = [[x, y]]; lab[y * fw + x] = 0;
    for (let g = 0; g < shape.length; g++) for (const [dx, dy] of N8) {
      const nx = shape[g][0] + dx, ny = shape[g][1] + dy;
      if (nx >= 0 && ny >= 0 && nx < fw && ny < fh && lab[ny * fw + nx] < 0 && s.data[at(f, nx, ny) + 3]) { lab[ny * fw + nx] = 0; shape.push([nx, ny]); }
    }
    const cx = shape.reduce((t, [sx]) => t + sx, 0) / shape.length, k = cuts.filter((c) => cx >= c).length;
    for (const [sx, sy] of shape) { lab[sy * fw + sx] = k; ext[k][0] = Math.min(ext[k][0], sx); ext[k][1] = Math.max(ext[k][1], sx); }
  }
  fig.push(lab);
}
// each figure's new left edge: right after the previous one's right edge, minus the overlap
// (SHIFTS=a,b,… sets the moves instead — an idle reuses the still's packing, its blades swing wider than the still's)
const shift = [0];
for (let k = 1; k < ext.length; k++) shift.push(shift[k - 1] + (ext[k][0] - ext[k - 1][1] - 1) + ov);
if (process.env.SHIFTS) process.env.SHIFTS.split(',').forEach((v, k) => { shift[k + 1] = +v; });
const ow = fw - shift[shift.length - 1];
const o = new PNG({ width: ow * cols, height: s.height });
for (let f = 0; f < n; f++) ext.forEach((_, k) => {
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (fig[f][y * fw + x] !== k) continue;
    s.data.copy(o.data, ((Math.floor(f / cols) * fh + y) * o.width + (f % cols) * ow + x - shift[k]) * 4, at(f, x, y), at(f, x, y) + 4);
  }
});
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${ext.length} figures ${JSON.stringify(ext)} (cuts ${cuts}, moved left ${shift}), overlap ${ov} px → frames ${ow} × ${fh} → ${out}`);
