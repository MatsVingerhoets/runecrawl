// task-pool-04 (.claude/skills/room-boss-sprite): a boss that is another boss in other colours (Crystalline Hunllef = the
// Corrupted Hunllef in crystal, 2026-11-07) — recolour the approved twin instead of a new RD drawing, so both rooms show
// the same creature. Every colour of <twin> takes the colour of <palette source> at the same brightness rank (darkest to
// darkest, lightest to lightest); the outline (near-black) stays. Shape and pixels are untouched.
// Usage: node scripts/room-boss-recolour-twin.mjs <twin.png> <palette source.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [twinPath, srcPath, out] = process.argv.slice(2);
const twin = PNG.sync.read(fs.readFileSync(twinPath)), src = PNG.sync.read(fs.readFileSync(srcPath));
const lum = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
const isOutline = (r, g, b) => lum(r, g, b) < 28;
const colours = (p) => {
  const n = new Map();
  for (let i = 0; i < p.data.length; i += 4) {
    if (p.data[i + 3] < 128 || isOutline(p.data[i], p.data[i + 1], p.data[i + 2])) continue;
    const k = (p.data[i] << 16) | (p.data[i + 1] << 8) | p.data[i + 2];
    n.set(k, (n.get(k) ?? 0) + 1);
  }
  return [...n.keys()].map((k) => [k >> 16, (k >> 8) & 255, k & 255]).sort((a, b) => lum(...a) - lum(...b));
};
const tc = colours(twin), sc = colours(src);
const map = new Map(tc.map((c, i) => [c.join(), sc[Math.round((i / Math.max(1, tc.length - 1)) * (sc.length - 1))]]));
for (let i = 0; i < twin.data.length; i += 4) {
  const m = map.get(`${twin.data[i]},${twin.data[i + 1]},${twin.data[i + 2]}`);
  if (twin.data[i + 3] >= 128 && m) [twin.data[i], twin.data[i + 1], twin.data[i + 2]] = m;
}
fs.writeFileSync(out, PNG.sync.write(twin));
console.log(`${out}: ${tc.length} colours → ${sc.length}-colour ramp of ${srcPath}`);
