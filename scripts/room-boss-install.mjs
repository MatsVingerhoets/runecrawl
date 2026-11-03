// task-pool-04: an approved room boss idle → board frames. Cuts RD's sheet (2 or 4 columns: read from its width) into its frames, all trimmed to the same
// box (the union of their content, so the feet stay put), no scaling → art/gen/enemy_<name>_fNN.png + the manifest entries,
// then prints the ROOM_BOSS_ART line (client/src/game/roomKit.ts) with a shadow suggestion: the row most feet end on (the
// lowest row at least a quarter of the columns reach) — `lift` = how far above the bottom row that is. Judge it on the board.
// Usage: node scripts/room-boss-install.mjs <sheet.png> <frameW> <frameH> <frames> <name> "<comment>" [fps=6]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, w, h, n, name, comment, fps = '6'] = process.argv.slice(2);
const W = +w, H = +h, N = +n;
const s = PNG.sync.read(fs.readFileSync(src)), C = Math.floor(s.width / W); // RD returns 2 × 4 (Vorkath) or 4 × 2 (Zulrah)
let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
for (let f = 0; f < N; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (s.data[((Math.floor(f / C) * H + y) * s.width + (f % C) * W + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
const names = Array.from({ length: N }, (_, f) => `enemy_${name}_f${String(f).padStart(2, '0')}`);
names.forEach((nm, f) => { const o = new PNG({ width: bw, height: bh }); PNG.bitblt(s, o, (f % C) * W + x0, Math.floor(f / C) * H + y0, bw, bh, 0, 0); fs.writeFileSync(`art/gen/${nm}.png`, PNG.sync.write(o)); });
const m = JSON.parse(fs.readFileSync('art/manifest.json', 'utf8'));
m.entries = m.entries.filter((e) => !names.includes(e.name));
const at = m.entries.findIndex((e) => e.name === 'enemy_skeleton_01') + 1;
m.entries.splice(at, 0, ...names.map((nm, f) => ({ name: nm, file: `${nm}.png`, w: bw, h: bh, scale: 1, optional: true, ...(f === 0 ? { $comment: comment } : {}) })));
fs.writeFileSync('art/manifest.json', `${JSON.stringify(m, null, 2)}\n`);
const f0 = PNG.sync.read(fs.readFileSync(`art/gen/${names[0]}.png`));
const bottoms = [];
for (let x = 0; x < bw; x++) for (let y = bh - 1; y >= 0; y--) if (f0.data[(y * bw + x) * 4 + 3]) { bottoms.push(y); break; }
let feet = bh - 1;
while (feet > 0 && bottoms.filter((b) => b >= feet).length < bottoms.length / 4) feet--;
console.log(`${N} frames ${bw} × ${bh} (box ${x0},${y0}–${x1},${y1})`);
console.log(`ROOM_BOSS_ART line: ${name}: { w: ${bw}, h: ${bh}, frames: ${N}, fps: ${fps}, shadow: { x: 0, w: ${bw}, lift: ${bh - 1 - feet} } },`);
