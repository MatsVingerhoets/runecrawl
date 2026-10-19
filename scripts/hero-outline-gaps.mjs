// The k-centroid shrink (team-characters-roster: Gnome child 36, owner 2026-10-19 "some pixels are a bit all over the
// place") thins the bold outline: figure pixels end up touching the background with no dark edge, and a few pale
// background-ish specks sit on the edge. Gaps get the take's own outline black; edge specks take their neighbours' colour.
// Usage: node scripts/hero-outline-gaps.mjs <still64 in> <out> [x,y=fromX,fromY | x,y=#r,g,b ...]
//   #r,g,b: a colour of the same take before the shrink (Gnome child's red lips 132,16,9, lost by the k-centroid)
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, ...manual] = process.argv.slice(2);
const a = PNG.sync.read(fs.readFileSync(src)), W = a.width, H = a.height;
const i4 = (x, y) => (y * W + x) * 4;
const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a.data[i4(x, y) + 3] > 0;
const sum = (x, y) => a.data[i4(x, y)] + a.data[i4(x, y) + 1] + a.data[i4(x, y) + 2];
const dark = (x, y) => op(x, y) && sum(x, y) < 120;
// the outline colour the take itself uses most
const counts = new Map();
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dark(x, y)) { const k = a.data.slice(i4(x, y), i4(x, y) + 4).join(); counts.set(k, (counts.get(k) ?? 0) + 1); }
const ink = [...counts].sort((p, q) => q[1] - p[1])[0][0].split(',').map(Number);
// manual: a single pixel takes another pixel's colour
for (const m of manual) {
  const [to, from] = m.split('='); const [x, y] = to.split(',').map(Number);
  if (from.startsWith('#')) a.data.set([...from.slice(1).split(',').map(Number), 255], i4(x, y));
  else { const [fx, fy] = from.split(',').map(Number); a.data.set(a.data.slice(i4(fx, fy), i4(fx, fy) + 4), i4(x, y)); }
}
const add = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (op(x, y)) continue;
  if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => op(x + dx, y + dy) && !dark(x + dx, y + dy))) add.push([x, y]);
}
for (const [x, y] of add) a.data.set(ink, i4(x, y));
console.log('outline colour', ink.join(','), 'gaps filled', add.length);
fs.writeFileSync(out, PNG.sync.write(a));
