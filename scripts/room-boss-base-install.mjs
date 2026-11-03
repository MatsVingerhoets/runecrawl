// task-pool-04 (.claude/skills/room-boss-sprite): a room boss's base prop (Zulrah's swamp puddle with its ripples, owner
// 2026-11-03) → board frames. Cuts a horizontal strip of <frames> frames, all trimmed to one box (the union of their
// content), no scaling → art/gen/enemy_<key>_base_fNN.png + manifest entries (after the boss's own frames), then prints the
// `base` field for ROOM_BOSS_ART: `cx` = where the prop's centre sits, in px from the boss frame's left edge.
// Usage: node scripts/room-boss-base-install.mjs <strip.png> <frames> <key> <cx> "<comment>" [fps=8]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, n, key, cx, comment, fps = '8'] = process.argv.slice(2);
const N = +n, s = PNG.sync.read(fs.readFileSync(src)), W = s.width / N, H = s.height;
let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
for (let f = 0; f < N; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s.data[(y * s.width + f * W + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
const names = Array.from({ length: N }, (_, f) => `enemy_${key}_base_f${String(f).padStart(2, '0')}`);
names.forEach((nm, f) => { const o = new PNG({ width: bw, height: bh }); PNG.bitblt(s, o, f * W + x0, y0, bw, bh, 0, 0); fs.writeFileSync(`art/gen/${nm}.png`, PNG.sync.write(o)); });
const m = JSON.parse(fs.readFileSync('art/manifest.json', 'utf8'));
m.entries = m.entries.filter((e) => !names.includes(e.name));
const boss = m.entries.map((e) => e.name).lastIndexOf(m.entries.filter((e) => e.name.startsWith(`enemy_${key}_f`)).at(-1)?.name);
const at = boss >= 0 ? boss + 1 : m.entries.length;
m.entries.splice(at, 0, ...names.map((nm, f) => ({ name: nm, file: `${nm}.png`, w: bw, h: bh, scale: 1, optional: true, ...(f === 0 ? { $comment: comment } : {}) })));
fs.writeFileSync('art/manifest.json', `${JSON.stringify(m, null, 2)}\n`);
console.log(`${N} frames ${bw} × ${bh} (box ${x0},${y0}–${x1},${y1})`);
console.log(`base field: base: { w: ${bw}, h: ${bh}, frames: ${N}, fps: ${fps}, cx: ${cx} },`);
