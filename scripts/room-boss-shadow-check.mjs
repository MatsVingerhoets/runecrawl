// task-pool-04 (.claude/skills/room-boss-sprite): checks a room boss's floor shadow against the owner's rule (2026-11-04):
// one oval directly under the standing boss, every foot ON it. For each foot (a column range), every floor pixel around its
// lowest pixels (1 row above to 2 below, 2 columns either side) must be inside groundShadow's oval; prints the misses.
// Usage: node scripts/room-boss-shadow-check.mjs <art/gen/enemy_<key>_f00.png> '<shadow json>' <a-b> [<a-b> …]
// e.g.   node scripts/room-boss-shadow-check.mjs art/gen/enemy_hydra_f00.png '{"x":4,"w":78,"lift":9,"ry":12}' 15-30 37-51 52-79
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [file, json, ...ranges] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(file)), W = s.width, H = s.height, foot = JSON.parse(json);
const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && s.data[(y * W + x) * 4 + 3] > 127;
// the same oval as roomKit groundShadow
const rx = foot.w / 2 + 2, ry = foot.ry ?? 3, up = foot.ry ?? 2, cx = foot.x + foot.w / 2, cy = H - 1 - (foot.lift ?? 0), inside = new Set();
for (let dy = -up; dy <= ry; dy++) {
  const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
  for (let x = Math.round(cx - half); x < Math.round(cx - half) + 2 * half; x++) inside.add(`${x},${cy + dy}`);
}
let bad = 0;
for (const r of ranges) {
  const [a, b] = r.split('-').map(Number); let miss = 0, tot = 0;
  for (let x = a - 2; x <= b + 2; x++) {
    const c = Math.min(Math.max(x, a), b); let low = -1;
    for (let y = H - 1; y >= 0; y--) if (op(c, y)) { low = y; break; }
    if (low < 0) continue;
    for (let y = low - 1; y <= low + 2; y++) { if (op(x, y)) continue; tot++; if (!inside.has(`${x},${y}`)) miss++; }
  }
  bad += miss; console.log(`${miss ? 'FAIL' : 'ok  '} foot ${r}: ${miss} of ${tot} floor px around it outside the shadow`);
}
process.exit(bad ? 1 : 0);
