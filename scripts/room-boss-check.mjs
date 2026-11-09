// task-pool-04 (.claude/skills/room-boss-sprite): the free checks on an RD room-boss still before the owner sees it —
// content box, edge contact, fit in the room's content area (92 × 48), colour count — plus an 8× close-up and the still in a
// Monster Room beside a hero (4×), both under client/public/art/ for the owner's links. No scaling of the sprite itself.
// Usage: node scripts/room-boss-check.mjs <key> <still.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [key, src] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src));
let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
const cols = new Set();
for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) {
  const i = (y * s.width + x) * 4;
  if (!s.data[i + 3]) continue;
  x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  cols.add(s.data.readUInt32BE(i));
}
const w = x1 - x0 + 1, h = y1 - y0 + 1;
const edges = [x0 === 0 && 'left', y0 === 0 && 'top', x1 === s.width - 1 && 'right', y1 === s.height - 1 && 'bottom'].filter(Boolean);
const fits = w <= 92 && h <= 48;
console.log(`canvas ${s.width} × ${s.height}; content ${w} × ${h} at (${x0}, ${y0}); ${cols.size} colours`);
console.log(edges.length ? `FAIL touches the ${edges.join(', ')} edge — cropped?` : 'ok  nothing touches the canvas edge');
console.log(fits ? 'ok  fits the 92 × 48 content area' : `FAIL ${w} × ${h} exceeds 92 × 48 — a size mock / k_centroid, never an RD retake`);

const up = (src, k, bg) => { const o = new PNG({ width: src.width * k, height: src.height * k }); for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) { const i = ((y / k | 0) * src.width + (x / k | 0)) * 4, j = (y * o.width + x) * 4, a = src.data[i + 3] / 255; for (let c = 0; c < 3; c++) o.data[j + c] = bg ? Math.round(src.data[i + c] * a + bg[c] * (1 - a)) : src.data[i + c]; o.data[j + 3] = bg ? 255 : src.data[i + 3]; } return o; };
fs.writeFileSync(`client/public/art/${key}-still-8x.png`, PNG.sync.write(up(s, 8, [90, 90, 90])));
// the room (a Monster Room with the gnome hero, 164 × 164): the sprite's bottom-centre on the enemy contact point
const room = PNG.sync.read(fs.readFileSync('client/public/art/room-boss-room-bg.png'));
const ox = 82 - Math.floor(w / 2) - x0, oy = 84 - (y1 + 1);
for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) { const i = (y * s.width + x) * 4, X = x + ox, Y = y + oy; if (!s.data[i + 3] || X < 0 || Y < 0 || X >= room.width || Y >= room.height) continue; const j = (Y * room.width + X) * 4, a = s.data[i + 3] / 255; for (let c = 0; c < 3; c++) room.data[j + c] = Math.round(s.data[i + c] * a + room.data[j + c] * (1 - a)); } // blended: a see-through (ghost) sprite shows the floor
fs.writeFileSync(`client/public/art/${key}-still-room.png`, PNG.sync.write(up(room, 4)));
console.log(`→ https://runecrawl-dev.matsv.me/art/${key}-still-room.png  https://runecrawl-dev.matsv.me/art/${key}-still-8x.png`);
