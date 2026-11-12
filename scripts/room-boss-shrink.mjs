// task-pool-04 (.claude/skills/room-boss-sprite): shrink an approved RD room-boss still with RD's k_centroid_downscale
// (0.001 USD, the pixel-art resize the owner approved). RD ignores alpha (transparent pixels count with their RGB — black
// after a despeck) and answers opaque, so: the input goes in flattened on white, and each output pixel gets its alpha back
// from the source — opaque where at least half of its source block was (the gap between Zulrah's body and tail stays open).
// Then the white k_centroid leaves along the outline (a halo from the white background) is cleared: near-white pixels
// (all channels ≥ 240) touching transparency, repeated until none is left.
// HALO=once: clear only one ring (white bosses — repeated, the clearing ate the Olm's belly, 2026-11-12).
// Usage: node scripts/room-boss-shrink.mjs <in.png> <out.png> <percent> [--post-only: redo only the local steps on <out.png>]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';

const [src, out, pct, mode] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src));
const w = Math.round((s.width * +pct) / 100), h = Math.round((s.height * +pct) / 100);
if (mode !== '--post-only') {
const flat = new PNG({ width: s.width, height: s.height });
for (let i = 0; i < s.data.length; i += 4) { const a = s.data[i + 3] / 255; for (let c = 0; c < 3; c++) flat.data[i + c] = Math.round(s.data[i + c] * a + 255 * (1 - a)); flat.data[i + 3] = 255; }
const flatPath = `${out}.flat.png`;
fs.writeFileSync(flatPath, PNG.sync.write(flat));
execFileSync('node', ['scripts/rd-edit.mjs', 'k_centroid_downscale', flatPath, out, JSON.stringify({ width: w, height: h })], { stdio: 'inherit' });
fs.rmSync(flatPath);
}
const p = PNG.sync.read(fs.readFileSync(out));
let cleared = 0;
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  let on = 0, n = 0;
  for (let sy = Math.floor((y * s.height) / h); sy < Math.floor(((y + 1) * s.height) / h); sy++) for (let sx = Math.floor((x * s.width) / w); sx < Math.floor(((x + 1) * s.width) / w); sx++) { n++; if (s.data[(sy * s.width + sx) * 4 + 3] > 127) on++; }
  if (on * 2 < n) { p.data.fill(0, (y * w + x) * 4, (y * w + x) * 4 + 4); cleared++; }
}
const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && p.data[(y * w + x) * 4 + 3] > 0;
let halo = 0;
if (process.env.HALO === 'once') { // a WHITE boss: exactly one ring, taken from a snapshot (clearing while scanning cascades through the white body)
  const ring = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (op(x, y) && p.data[i] >= 240 && p.data[i + 1] >= 240 && p.data[i + 2] >= 240 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !op(x + dx, y + dy))) ring.push(i); }
  for (const i of ring) p.data.fill(0, i, i + 4);
  halo = ring.length;
} else for (let changed = true; changed;) {
  changed = false;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (!op(x, y) || p.data[i] < 240 || p.data[i + 1] < 240 || p.data[i + 2] < 240) continue;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !op(x + dx, y + dy))) { p.data.fill(0, i, i + 4); halo++; changed = true; }
  }
}
fs.writeFileSync(out, PNG.sync.write(p));
fs.rmSync(`${out}.response.json`, { force: true });
console.log(`${s.width} × ${s.height} → ${w} × ${h}; ${cleared} background px made transparent, ${halo} white halo px cleared`);
