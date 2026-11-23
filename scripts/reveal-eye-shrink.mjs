// sys-15b (owner 2026-11-23: "its too big"): Retro Diffusion's eye of light at half size — a size change of an approved
// picture is a free resize, never an RD retake. Each 2×2 block becomes its brightest pixel (light on black: keeps the
// thin bright lines of the eye and the swirl). The beam between eye and swirl is a plain column, so one of its rows is
// repeated to make it long enough to reach the floor again; nothing else is redrawn.
// usage: node scripts/reveal-eye-shrink.mjs <in 96x160> <out> [beamRow=52] [extra=44]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, beamRow = '52', extra = '44'] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(src)), w = p.width / 2, h = p.height / 2, E = Number(extra), B = Number(beamRow);
const half = new PNG({ width: w, height: h });
const lum = (i) => p.data[i] + p.data[i + 1] + p.data[i + 2];
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  let best = -1, at = 0;
  for (let d = 0; d < 4; d++) { const i = ((y * 2 + (d >> 1)) * p.width + x * 2 + (d & 1)) * 4; if (lum(i) > best) { best = lum(i); at = i; } }
  p.data.copy(half.data, (y * w + x) * 4, at, at + 4);
}
const o = new PNG({ width: w, height: h + E });
for (let y = 0; y < h + E; y++) { const sy = y <= B ? y : y <= B + E ? B : y - E; half.data.copy(o.data, y * w * 4, sy * w * 4, (sy + 1) * w * 4); }
fs.writeFileSync(out, PNG.sync.write(o));
console.log(out, o.width, o.height);
