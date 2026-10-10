// RD animation sheet → one horizontal strip (item-anim-01): RD returns frames in a grid (e.g. 4 × 3 for 12 frames of
// 64 px); the preview page plays a strip with CSS steps(). Frames are copied untouched, left → right, top → bottom.
// `--clear-black`: RD VFX takes on "a plain black background" sometimes keep a black square after remove_bg; near-black
// pixels (every channel < 16) become transparent — background only, the effect's own pixels are left as they are.
// usage: node scripts/rd-anim-strip.mjs <sheet.png> <strip.png> [frame=64] [frames=all] [--clear-black]
import { PNG } from 'pngjs';
import fs from 'node:fs';
const args = process.argv.slice(2), clearBlack = args.includes('--clear-black');
const [inFile, outFile, sizeArg = '64', countArg] = args.filter((a) => a !== '--clear-black');
const S = +sizeArg, sheet = PNG.sync.read(fs.readFileSync(inFile));
const cols = sheet.width / S, rows = sheet.height / S, n = countArg ? +countArg : cols * rows;
const strip = new PNG({ width: S * n, height: S });
for (let f = 0; f < n; f++) {
  const cx = (f % cols) * S, cy = Math.floor(f / cols) * S;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const si = ((cy + y) * sheet.width + cx + x) * 4, di = (y * strip.width + f * S + x) * 4;
    for (let c = 0; c < 4; c++) strip.data[di + c] = sheet.data[si + c];
    if (clearBlack && sheet.data[si] < 16 && sheet.data[si + 1] < 16 && sheet.data[si + 2] < 16) strip.data[di + 3] = 0;
  }
}
fs.writeFileSync(outFile, PNG.sync.write(strip));
console.log(`${inFile}: ${cols}×${rows} grid → ${n} frames`);
