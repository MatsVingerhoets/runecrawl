// Preview of an RD animation sheet (item-anim-01): 3× on the modal parchment, frame grid lines. usage: node scripts/rd-anim-sheet.mjs <sheet.png> <out.png>
import { PNG } from 'pngjs'; import fs from 'node:fs';
const [inF, outF] = process.argv.slice(2), Z = 3, BG = [227, 197, 144];
const s = PNG.sync.read(fs.readFileSync(inF)), o = new PNG({ width: s.width * Z, height: s.height * Z });
for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) {
  const si = (Math.floor(y / Z) * s.width + Math.floor(x / Z)) * 4, di = (y * o.width + x) * 4, a = s.data[si + 3] / 255;
  for (let c = 0; c < 3; c++) o.data[di + c] = Math.round(s.data[si + c] * a + BG[c] * (1 - a));
  o.data[di + 3] = 255;
  if (x % (64 * Z) === 0 || y % (64 * Z) === 0) { o.data[di] = 120; o.data[di + 1] = 90; o.data[di + 2] = 50; }
}
fs.writeFileSync(outF, PNG.sync.write(o));
