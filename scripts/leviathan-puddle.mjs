// task-pool-04: the Leviathan's pool (owner 2026-11-05: "can you add a puddle to leviathan like zulrahs. but make it bigger and
// more blue"). Zulrah's approved RD puddle (row 118, no outline, art/gen/candidates/room-boss/zulrah-puddle-60.png) scaled up
// nearest-neighbour by <scale>, each of its colours moved to a blue water ramp by brightness rank (darkest → deep blue), so its
// shading stays RD's. Ripples: scripts/zulrah-ripples.mjs with blue tones.
// Usage: node scripts/leviathan-puddle.mjs <out.png> [scale=1.35]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [out, scaleArg = '1.35'] = process.argv.slice(2);
const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/room-boss/zulrah-puddle-60.png')), k = +scaleArg;
const W = Math.round(src.width * k), H = Math.round(src.height * k), o = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const sx = Math.floor((x * src.width) / W), sy = Math.floor((y * src.height) / H);
  src.data.copy(o.data, (y * W + x) * 4, (sy * src.width + sx) * 4, (sy * src.width + sx) * 4 + 4);
}
const RAMP = [[0x16, 0x2c, 0x48], [0x1f, 0x3f, 0x63], [0x2a, 0x55, 0x80], [0x37, 0x6c, 0x9c], [0x4d, 0x87, 0xb5], [0x6f, 0xa6, 0xcc]];
const lum = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
const cols = new Map();
for (let i = 0; i < o.data.length; i += 4) if (o.data[i + 3]) cols.set(o.data.readUInt32BE(i), [o.data[i], o.data[i + 1], o.data[i + 2]]);
const ranked = [...cols.entries()].sort((a, b) => lum(a[1]) - lum(b[1]));
const map = new Map(ranked.map(([key], r) => [key, RAMP[Math.min(RAMP.length - 1, Math.floor((r * RAMP.length) / ranked.length))]]));
for (let i = 0; i < o.data.length; i += 4) if (o.data[i + 3]) o.data.set(map.get(o.data.readUInt32BE(i)), i);
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${W} × ${H}, ${ranked.length} colours → ${RAMP.length} blues`);
