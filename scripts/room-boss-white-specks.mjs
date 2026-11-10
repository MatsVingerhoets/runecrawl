// task-pool-04 (.claude/skills/room-boss-sprite): the k_centroid shrink can leave a pure-white halo pixel inside a dark boss
// (Demonic gorilla at 40 %, PROMPTS 205: one in the gap under its belly, one on a claw) and RD's idle carries it through
// every frame. Each near-white pixel (r, g, b > 225) takes the most common colour of its 8 neighbours that are neither
// white nor transparent; a white pixel with no such neighbour is cleared. Nothing else is touched — RD's motion stays.
// Usage: node scripts/room-boss-white-specks.mjs <in.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(inp)), src = Buffer.from(p.data);
const white = (i) => src[i + 3] && src[i] > 225 && src[i + 1] > 225 && src[i + 2] > 225;
let n = 0;
for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
  const i = (y * p.width + x) * 4;
  if (!white(i)) continue;
  const votes = new Map();
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const X = x + dx, Y = y + dy, j = (Y * p.width + X) * 4;
    if ((!dx && !dy) || X < 0 || Y < 0 || X >= p.width || Y >= p.height || !src[j + 3] || white(j)) continue;
    const k = `${src[j]},${src[j + 1]},${src[j + 2]}`;
    votes.set(k, (votes.get(k) ?? 0) + 1);
  }
  const best = [...votes.entries()].sort((a, b) => b[1] - a[1])[0];
  if (best) { const [r, g, b] = best[0].split(',').map(Number); p.data[i] = r; p.data[i + 1] = g; p.data[i + 2] = b; } else p.data[i + 3] = 0;
  n++;
}
fs.writeFileSync(out, PNG.sync.write(p));
console.log(`${out}: ${n} white px recoloured`);
