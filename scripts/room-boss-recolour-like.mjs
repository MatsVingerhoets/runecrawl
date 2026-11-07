// task-pool-04 (.claude/skills/room-boss-sprite): a twin boss's idle from the other twin's idle (Crystalline Hunllef from the
// Corrupted Hunllef's RD idle, 2026-11-07 — the owner approved the crystal still as a recolour, "yea the recolor i pretty
// good"): the colour map is read from the two approved stills pixel by pixel (<from still> colour → the <to still> colour at
// the same spot, majority vote); a sheet colour the stills don't share takes the map of its nearest mapped colour. Same
// motion, same pixels, other colours.
// Usage: node scripts/room-boss-recolour-like.mjs <sheet.png> <from still.png> <to still.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [sheetPath, fromPath, toPath, out] = process.argv.slice(2);
const sheet = PNG.sync.read(fs.readFileSync(sheetPath)), A = PNG.sync.read(fs.readFileSync(fromPath)), B = PNG.sync.read(fs.readFileSync(toPath));
if (A.width !== B.width || A.height !== B.height) throw new Error('the two stills must be the same size');
const key = (d, i) => (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
const votes = new Map();
for (let i = 0; i < A.data.length; i += 4) {
  if (A.data[i + 3] < 128 || B.data[i + 3] < 128) continue;
  const a = key(A.data, i), b = key(B.data, i), v = votes.get(a) ?? new Map();
  v.set(b, (v.get(b) ?? 0) + 1); votes.set(a, v);
}
const map = new Map([...votes].map(([a, v]) => [a, [...v].sort((x, y) => y[1] - x[1])[0][0]]));
const rgb = (k) => [k >> 16, (k >> 8) & 255, k & 255], known = [...map.keys()];
let near = 0;
for (let i = 0; i < sheet.data.length; i += 4) {
  if (sheet.data[i + 3] === 0) continue;
  const k = key(sheet.data, i);
  let m = map.get(k);
  if (m === undefined) {
    const [r, g, b] = rgb(k);
    const best = known.reduce((p, c) => { const [cr, cg, cb] = rgb(c), d = (cr - r) ** 2 + (cg - g) ** 2 + (cb - b) ** 2; return d < p[1] ? [c, d] : p; }, [0, Infinity])[0];
    m = map.get(best); map.set(k, m); known.push(k); near++;
  }
  [sheet.data[i], sheet.data[i + 1], sheet.data[i + 2]] = rgb(m);
}
fs.writeFileSync(out, PNG.sync.write(sheet));
console.log(`${votes.size} still colours mapped, ${near} sheet colours by nearest → ${out}`);
