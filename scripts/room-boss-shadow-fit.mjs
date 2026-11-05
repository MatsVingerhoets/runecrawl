// task-pool-04 (.claude/skills/room-boss-sprite): finds the smallest floor shadow that passes the owner's shadow rule
// (scripts/room-boss-shadow-check.mjs: every floor pixel around each foot inside the oval) in EVERY idle frame — the same
// oval as roomKit groundShadow. Prints the best few; still look at the board capture before showing it.
// Usage: node scripts/room-boss-shadow-fit.mjs <key> <a-b> [<a-b> …]     (foot column ranges, as in the check script)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [key, ...ranges] = process.argv.slice(2);
const frames = [];
for (let f = 0; fs.existsSync(`art/gen/enemy_${key}_f${String(f).padStart(2, '0')}.png`); f++) frames.push(PNG.sync.read(fs.readFileSync(`art/gen/enemy_${key}_f${String(f).padStart(2, '0')}.png`)));
const W = frames[0].width, H = frames[0].height;
const feet = ranges.map((r) => r.split('-').map(Number));
// every floor pixel the rule checks, over all frames
const need = new Set();
for (const s of frames) {
  const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && s.data[(y * W + x) * 4 + 3] > 127;
  for (const [a, b] of feet) for (let x = a - 2; x <= b + 2; x++) {
    const c = Math.min(Math.max(x, a), b); let low = -1;
    for (let y = H - 1; y >= 0; y--) if (op(c, y)) { low = y; break; }
    if (low < 0) continue;
    for (let y = low - 1; y <= low + 2; y++) if (!op(x, y)) need.add(`${x},${y}`);
  }
}
const oval = ({ x, w, lift, ry }) => { // roomKit groundShadow
  const rx = w / 2 + 2, up = ry, cx = x + w / 2, cy = H - 1 - lift, inside = new Set();
  for (let dy = -up; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    for (let X = Math.round(cx - half); X < Math.round(cx - half) + 2 * half; X++) inside.add(`${X},${cy + dy}`);
  }
  return inside;
};
const hits = [];
for (let w = 8; w <= W + 8; w += 2) for (let x = -6; x + w <= W + 6; x++) for (let ry = 3; ry <= 14; ry++) for (let lift = 0; lift <= 14; lift++) {
  const o = oval({ x, w, lift, ry });
  let ok = true;
  for (const p of need) if (!o.has(p)) { ok = false; break; }
  if (ok) hits.push({ x, w, lift, ry, area: o.size });
}
hits.sort((a, b) => a.area - b.area);
if (!hits.length) console.log('no oval passes — check the foot ranges');
for (const h of hits.slice(0, 5)) console.log(JSON.stringify({ x: h.x, w: h.w, lift: h.lift, ry: h.ry }), `area ${h.area}`);
