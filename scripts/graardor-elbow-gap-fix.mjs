// task-pool-04: Graardor's RD idle — owner 2026-11-04 (after the arm fix): "graardors right arm still has the grey area
// inbetween". At elbow height RD bridges belly and right arm (viewer's right) with a 2-row bar of belt brown + armour grey;
// the still has a gap there in every row. In every frame (rows 54–55, x 55–58 of the 88 × 96 frame) the bar is cut: belt
// end and arm edge get the black outline, the pixels between go transparent. Nothing else changes.
// Usage: node scripts/graardor-elbow-gap-fix.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 88, FH = 96, C = s.width / FW, N = C * (s.height / FH), INK = [4, 4, 0, 255], CLEAR = [0, 0, 0, 0];
const EDIT = [[56, 54, INK], [57, 54, CLEAR], [58, 54, INK], [55, 55, INK], [56, 55, CLEAR], [57, 55, CLEAR], [58, 55, INK]];
const at = (img, f, x, y) => ((Math.floor(f / C) * FH + y) * img.width + (f % C) * FW + x) * 4;
for (let f = 0; f < N; f++) for (const [x, y, c] of EDIT) o.data.set(c, at(o, f, x, y));
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`elbow bar cut in ${N} frames`);
if (ba) { // before (top) / after (bottom), right half of each frame, 6×
  const K = 6, X0 = 40, X1 = 80, Y0 = 40, Y1 = 72, w = (X1 - X0) * K, h = (Y1 - Y0) * K, b = new PNG({ width: (w + 4) * N, height: h * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(img, f, X0 + Math.floor(x / K), Y0 + Math.floor(y / K));
    const c = img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : [255, 0, 255];
    b.data.set([...c, 255], ((row * (h + 4) + y) * b.width + f * (w + 4) + x) * 4);
  }
  fs.writeFileSync(ba, PNG.sync.write(b));
}
