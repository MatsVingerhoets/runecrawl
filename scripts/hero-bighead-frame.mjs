// Framing image for an RD still with a bigger head (team-characters-roster, Sir Amik Varze 2026-10-19): the OSRS render's
// realistic proportions leave a 5-px head at 44 px tall, and RD turned that face to mush in every take (owner: "his face
// is really mangled"). The render's own head (rows above neckY) is scaled up by `scale` around its centre, set back onto
// the neck, and the whole figure is box-scaled to `height` px on a 48 × 48 white canvas — the guide only; RD draws the sprite.
// Usage: node scripts/hero-bighead-frame.mjs <render png> <out png> <neckY> <headX0,headX1> <scale> [height=44]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, neckArg, hxArg, scaleArg, hArg = '44'] = process.argv.slice(2);
const r = PNG.sync.read(fs.readFileSync(src)), neck = +neckArg, [hx0, hx1] = hxArg.split(',').map(Number), k = +scaleArg;
const op = (x, y) => r.data[(y * r.width + x) * 4 + 3] > 128;
let top = 0; while (top < neck && ![...Array(r.width).keys()].some((x) => op(x, top))) top++;
const headH = neck - top, cx = (hx0 + hx1) / 2, newH = Math.round(headH * k), lift = newH - headH;
// big canvas: original body shifted down by `lift`, enlarged head on top
const W = r.width + Math.round((hx1 - hx0) * (k - 1)) + 2, padX = Math.round((W - r.width) / 2), H = r.height + lift;
const big = new Uint8Array(W * H * 4);
// everything outside the head's columns (shoulder plates above the neck line) stays at its own size, moved down with the body
for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) { if (y < neck && x >= hx0 && x <= hx1) continue; const i = (y * r.width + x) * 4, d = ((y + lift) * W + x + padX) * 4; for (let c = 0; c < 4; c++) big[d + c] = r.data[i + c]; }
for (let y = 0; y < newH; y++) for (let x = 0; x < W; x++) {
  const sx = Math.round(cx + (x - padX - cx) / k), sy = Math.round(top + y / k); if (sx < 0 || sx >= r.width || sy >= neck) continue;
  if (sx < hx0 || sx > hx1) continue; const i = (sy * r.width + sx) * 4; if (r.data[i + 3] <= 128) continue; const d = ((top + y) * W + x) * 4; for (let c = 0; c < 4; c++) big[d + c] = r.data[i + c];
}
let x0 = W, x1 = 0, y0 = H, y1 = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (big[(y * W + x) * 4 + 3] > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const TH = +hArg, s = (y1 - y0 + 1) / TH, TW = Math.round((x1 - x0 + 1) / s), ox = Math.round((48 - TW) / 2), oy = Math.round((48 - TH) / 2);
const o = new PNG({ width: 48, height: 48 }); for (let i = 0; i < o.data.length; i += 4) o.data.set([255, 255, 255, 255], i);
for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
  let c = [0, 0, 0], n = 0, t = 0;
  for (let y = Math.floor(y0 + ty * s); y < Math.floor(y0 + (ty + 1) * s); y++) for (let x = Math.floor(x0 + tx * s); x < Math.floor(x0 + (tx + 1) * s); x++) { t++; const i = (y * W + x) * 4; if (big[i + 3] > 128) { n++; for (let q = 0; q < 3; q++) c[q] += big[i + q]; } }
  if (n * 2 >= t) o.data.set([...c.map((v) => Math.round(v / n)), 255], ((oy + ty) * 48 + ox + tx) * 4);
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`head rows ${top}–${neck} ×${k}; figure ${TW}×${TH} at ${ox},${oy}`);
