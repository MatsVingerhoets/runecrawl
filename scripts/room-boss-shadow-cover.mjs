// task-pool-04 (.claude/skills/room-boss-sprite): does every foot stand on the shadow? (owner 2026-11-08: "shellbane gryphons
// shadow is not on his back foot … these are rather obvious fixes"). An oval is thin at its ends, so a foot near the end of
// the right columns can still miss it. Feet = runs of columns whose lowest opaque pixel lies in the bottom <depth> rows of
// a frame; for each foot, in every frame, the shadow (same oval maths as roomKit's ovalShadow) must show in the 2 rows
// below the foot's lowest pixel under at least 80 % of the foot's columns (toe tips in a raised frame may sit above it) and reach MARGIN (4) px past both of its sides. The first
// version only asked for 1 shadow row under most columns and passed the gryphon at { x: 14, w: 62, lift: 2, ry: 5 }, where
// the board showed a sliver at the hind paw's heel — the shadow is drawn behind the sprite, so only what sticks out shows.
// Still confirm by eye in the board capture. Prints each foot's worst frame; FAIL when it misses.
// Usage: node scripts/room-boss-shadow-cover.mjs <key> '<shadow JSON: {"x":..,"w":..,"lift":..,"ry":..} or [..]>' [depth = 8]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [key, shadowArg, depthArg] = process.argv.slice(2);
const feet0 = JSON.parse(shadowArg), shadows = Array.isArray(feet0) ? feet0 : [feet0], depth = +(depthArg ?? 8);
const frames = fs.readdirSync('art/gen').filter((f) => new RegExp(`^enemy_${key}_f\\d+\\.png$`).test(f)).sort();
let fails = 0; const worst = new Map();
for (const file of frames) {
  const p = PNG.sync.read(fs.readFileSync(`art/gen/${file}`)), W = p.width, H = p.height;
  // shadow pixel rows in sprite coordinates (y can run below H)
  const cover = new Map();
  for (const f of shadows) {
    const rx = f.w / 2 + 2, ry = f.ry ?? 3, up = f.ry ?? 2, cx = f.x + f.w / 2, cy = H - 1 - (f.lift ?? 0);
    for (let dy = -up; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
      if (half <= 0) continue;
      const row = cover.get(cy + dy) ?? new Set();
      for (let x = Math.round(cx - half); x < Math.round(cx - half) + 2 * half; x++) row.add(x);
      cover.set(cy + dy, row);
    }
  }
  const low = []; for (let x = 0; x < W; x++) { let b = -1; for (let y = H - 1; y >= 0; y--) if (p.data[(y * W + x) * 4 + 3]) { b = y; break; } low.push(b); }
  const runs = []; let s = -1;
  for (let x = 0; x <= W; x++) { const on = x < W && low[x] >= H - depth; if (on && s < 0) s = x; if (!on && s >= 0) { runs.push([s, x - 1]); s = -1; } }
  for (const [a, b] of runs) {
    const MARGIN = 4; let hit = 0;
    for (let x = a; x <= b; x++) if (cover.get(low[x] + 1)?.has(x) && cover.get(low[x] + 2)?.has(x)) hit++;
    const bottom = Math.max(...low.slice(a, b + 1));
    const wide = [1, 2].every((d) => { const r = cover.get(bottom + d); return r?.has(a - MARGIN) && r?.has(b + MARGIN); });
    const share = wide ? hit / (b - a + 1) : 0, k = `${a}-${b}`;
    if (!worst.has(k) || share < worst.get(k).share) worst.set(k, { share, file, bottom: Math.max(...low.slice(a, b + 1)) });
  }
}
for (const [k, v] of [...worst].sort((a, b) => parseInt(a[0]) - parseInt(b[0]))) {
  const bad = v.share < 0.8; if (bad) fails++;
  console.log(`${bad ? 'FAIL' : 'ok  '} foot cols ${k} (lowest row ${v.bottom}): ${Math.round(v.share * 100)} % on the shadow at worst (${v.file})`);
}
console.log(fails ? `${key}: ${fails} foot run(s) off the shadow` : `${key}: every foot on the shadow`);
