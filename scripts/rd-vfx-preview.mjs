// Preview of an RD VFX sheet (item-anim-01): every frame at 2× on the dark modal brown, to judge an effect's frames.
// usage: node scripts/rd-vfx-preview.mjs <sheet.png> <out.png>
import { PNG } from 'pngjs';
import fs from 'node:fs';
const [inF, outF] = process.argv.slice(2), Z = 2, BG = [36, 26, 18];
const s = PNG.sync.read(fs.readFileSync(inF)), o = new PNG({ width: s.width * Z, height: s.height * Z });
for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) {
  const si = (Math.floor(y / Z) * s.width + Math.floor(x / Z)) * 4, di = (y * o.width + x) * 4, a = s.data[si + 3] / 255;
  for (let c = 0; c < 3; c++) o.data[di + c] = Math.round(s.data[si + c] * a + BG[c] * (1 - a));
  o.data[di + 3] = 255;
}
fs.writeFileSync(outF, PNG.sync.write(o));
