// sys-15b: turns Retro Diffusion's sunbeams (drawn on black) into a light layer for the reveal pulse. Black is "no
// light": each pixel's alpha is its brightness, its colour the same hue at full strength (drawn additively on the room).
// The square's borders are feathered over `edge` px so the beams fade out instead of ending on a straight cut.
// usage: node scripts/reveal-beams-key.mjs <in.png> <out.png> [edge=14] [gamma=1]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, edge = '14', gamma = '1'] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(src)), E = Number(edge);
for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
  const i = (y * p.width + x) * 4, [r, g, b] = [p.data[i], p.data[i + 1], p.data[i + 2]], m = Math.max(r, g, b);
  if (m < 12) { p.data[i + 3] = 0; continue; }
  const d = Math.min(x, y, p.width - 1 - x, p.height - 1 - y), feather = Math.min(1, (d + 1) / E);
  p.data[i] = Math.round((r / m) * 255); p.data[i + 1] = Math.round((g / m) * 255); p.data[i + 2] = Math.round((b / m) * 255);
  p.data[i + 3] = Math.round(Math.pow(m / 255, Number(gamma)) * feather * 255);
}
fs.writeFileSync(out, PNG.sync.write(p));
console.log(out, p.width, p.height);
