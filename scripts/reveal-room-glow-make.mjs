// sys-15b (owner 2026-11-22: "have the room lit up like it is now"): the reveal pulse's light on the whole room — a
// 160-px square of the beam's gold, brightest around the pool of light where the beam lands and thinning out in whole
// steps (no smooth gradient). Drawn additively on the board, so alpha = light. The beam itself is Retro Diffusion's.
// usage: node scripts/reveal-room-glow-make.mjs <out.png> [poolX=80] [poolY=127]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [out, px = '80', py = '127'] = process.argv.slice(2), ROOM = 160;
const p = new PNG({ width: ROOM, height: ROOM });
for (let y = 0; y < ROOM; y++) for (let x = 0; x < ROOM; x++) {
  const i = (y * ROOM + x) * 4, far = Math.floor(Math.hypot(x + 0.5 - Number(px), y + 0.5 - Number(py)) / 26);
  p.data[i] = 255; p.data[i + 1] = 214; p.data[i + 2] = 118; p.data[i + 3] = Math.max(44, 124 - far * 11);
}
fs.writeFileSync(out, PNG.sync.write(p));
console.log(out, ROOM, ROOM);
