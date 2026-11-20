// sys-15b: cuts Retro Diffusion's teleport bubble sheet (drawn on black) free of its background. Only the black around
// the bubble goes (flood-filled from each frame's border, so dark pixels inside the bubble stay); no pixel is moved or
// recoloured. The board draws the result see-through over the hero.
// usage: node scripts/teleport-key.mjs <in.png> <out.png> [frame=64] [dark=24]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, frame = '64', dark = '24'] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(src)), F = Number(frame), D = Number(dark);
const isDark = (x, y) => { const i = (y * p.width + x) * 4; return Math.max(p.data[i], p.data[i + 1], p.data[i + 2]) < D; };
let cut = 0;
for (let fy = 0; fy < p.height; fy += F) for (let fx = 0; fx < p.width; fx += F) {
  const seen = new Set(), todo = [];
  for (let k = 0; k < F; k++) todo.push([fx + k, fy], [fx + k, fy + F - 1], [fx, fy + k], [fx + F - 1, fy + k]);
  while (todo.length) {
    const [x, y] = todo.pop(), key = y * p.width + x;
    if (x < fx || y < fy || x >= fx + F || y >= fy + F || seen.has(key) || !isDark(x, y)) continue;
    seen.add(key); p.data[key * 4 + 3] = 0; cut++;
    todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
}
fs.writeFileSync(out, PNG.sync.write(p));
console.log(out, p.width, p.height, 'cleared', cut);
