// task-pool-04 (.claude/skills/room-boss-sprite): a size mock of a room boss standing in its base prop (Zulrah in its swamp
// puddle) — the room background, the prop centred under the boss at sprite column <cx> with its middle row on the enemy
// contact point (room y 84), then the boss exactly as room-boss-check.mjs places it. 4× → client/public/art/<key>-base-room.png
// Usage: node scripts/room-boss-base-mock.mjs <key> <still.png> <prop.png> <cx>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [key, still, prop, cx] = process.argv.slice(2);
const read = (f) => PNG.sync.read(fs.readFileSync(f));
const s = read(still), p = read(prop), room = read('client/public/art/room-boss-room-bg.png');
const box = (img) => { let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (img.data[(y * img.width + x) * 4 + 3]) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } return { x0, y0, x1, y1 }; };
const blit = (img, ox, oy) => { for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) { const i = (y * img.width + x) * 4, X = x + ox, Y = y + oy; if (!img.data[i + 3] || X < 0 || Y < 0 || X >= room.width || Y >= room.height) continue; room.data.set(img.data.subarray(i, i + 4), (Y * room.width + X) * 4); } };
const b = box(s), ox = 82 - Math.floor((b.x1 - b.x0 + 1) / 2) - b.x0, oy = 84 - (b.y1 + 1);
const q = box(p);
blit(p, ox + +cx - Math.floor((q.x0 + q.x1 + 1) / 2), 84 - Math.floor((q.y0 + q.y1 + 1) / 2));
blit(s, ox, oy);
const k = 4, o = new PNG({ width: room.width * k, height: room.height * k });
for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) o.data.set(room.data.subarray((((y / k) | 0) * room.width + ((x / k) | 0)) * 4, (((y / k) | 0) * room.width + ((x / k) | 0)) * 4 + 4), (y * o.width + x) * 4);
fs.writeFileSync(`client/public/art/${key}-base-room.png`, PNG.sync.write(o));
console.log(`→ https://runecrawl-dev.matsv.me/art/${key}-base-room.png`);
