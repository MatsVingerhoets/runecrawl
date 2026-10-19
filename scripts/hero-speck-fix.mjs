// Single wrong pixels in a 64 × 64 still (team-characters-roster, Hans: RD's near-white background specks 238,238,234
// left on his hair, beside his hands and between his legs) take their 8 neighbours' most common colour — transparent at
// the figure's edge, the surrounding colour inside. Nothing redrawn.
// Usage: node scripts/hero-speck-fix.mjs <in png> <out png> "x,y;x,y;…"
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, list] = process.argv.slice(2);
const a = PNG.sync.read(fs.readFileSync(src)), W = a.width, pts = list.split(';').map((p) => p.split(',').map(Number));
const bad = new Set(pts.map(([x, y]) => `${x},${y}`));
for (const [x, y] of pts) {
  const c = new Map();
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const nx = x + dx, ny = y + dy; if ((!dx && !dy) || bad.has(`${nx},${ny}`) || nx < 0 || ny < 0 || nx >= W || ny >= a.height) continue;
    const j = (ny * W + nx) * 4, k = a.data[j + 3] ? a.data.slice(j, j + 4).join(',') : '0,0,0,0'; c.set(k, (c.get(k) || 0) + 1);
  }
  const best = [...c].sort((p, q) => q[1] - p[1])[0][0]; a.data.set(best.split(',').map(Number), (y * W + x) * 4);
  console.log(`${x},${y} → ${best}`);
}
fs.writeFileSync(out, PNG.sync.write(a));
