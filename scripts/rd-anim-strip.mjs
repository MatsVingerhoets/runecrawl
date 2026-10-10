// RD animation sheet → one horizontal strip (item-anim-01): RD returns frames in a grid (e.g. 4 × 3 for 12 frames of
// 64 px); the preview page plays a strip with CSS steps(). Frames are copied untouched, left → right, top → bottom.
// usage: node scripts/rd-anim-strip.mjs <sheet.png> <strip.png> [frame=64] [frames=all]
import { PNG } from 'pngjs';
import fs from 'node:fs';
const [inFile, outFile, sizeArg = '64', countArg] = process.argv.slice(2);
const S = +sizeArg, sheet = PNG.sync.read(fs.readFileSync(inFile));
const cols = sheet.width / S, rows = sheet.height / S, n = countArg ? +countArg : cols * rows;
const strip = new PNG({ width: S * n, height: S });
for (let f = 0; f < n; f++) {
  const cx = (f % cols) * S, cy = Math.floor(f / cols) * S;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const si = ((cy + y) * sheet.width + cx + x) * 4, di = (y * strip.width + f * S + x) * 4;
    for (let c = 0; c < 4; c++) strip.data[di + c] = sheet.data[si + c];
  }
}
fs.writeFileSync(outFile, PNG.sync.write(strip));
console.log(`${inFile}: ${cols}×${rows} grid → ${n} frames`);
