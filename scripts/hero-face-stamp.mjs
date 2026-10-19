// A face part RD redraws in every frame (owner 2026-10-19: Duradel's mouth "is moving, this looks goofy" in his walk) is
// copied 1:1 from one reference frame into all the others — the take's own pixels, moved with the head (offset = the
// position of the first pure-white eye pixel vs the reference's), nothing redrawn.
// Usage: node scripts/hero-face-stamp.mjs <in sheet> <out sheet> <refFrame> <x0,x1> <dy0,dy1>
// REF=<64×64 still> takes the block from the approved still instead (refFrame 0) — Gnome child: RD turned his pupils and lips green
//   x0..x1: columns of the block (frame coords, reference frame), dy0..dy1: its rows relative to the eye row
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, refF, xs, dys] = process.argv.slice(2);
const F = 64, a = PNG.sync.read(fs.readFileSync(src)), ref = PNG.sync.read(fs.readFileSync(process.env.REF ?? src));
const [x0, x1] = xs.split(',').map(Number), [dy0, dy1] = dys.split(',').map(Number);
const px = (f, x, y, img = a) => ((Math.floor(f / 4) * F + y) * img.width + (f % 4) * F + x) * 4;
const eye = (img, f) => { for (let y = 8; y < 34; y++) for (let x = 16; x < 48; x++) { const i = px(f, x, y, img); if (img.data[i + 3] && img.data[i] >= 250 && img.data[i + 1] >= 250 && img.data[i + 2] >= 250) return [x, y]; } return null; };
const [rx, ry] = eye(ref, +refF);
for (let f = 0; f < 8; f++) {
  const e = eye(a, f); if (!e) { console.log('frame', f, 'no eye found — left as is'); continue; }
  const dx = e[0] - rx, dy = e[1] - ry;
  for (let y = ry + dy0; y <= ry + dy1; y++) for (let x = x0; x <= x1; x++) { const s = px(+refF, x, y, ref), d = px(f, x + dx, y + dy); for (let c = 0; c < 4; c++) a.data[d + c] = ref.data[s + c]; }
  console.log('frame', f, 'offset', dx, dy);
}
fs.writeFileSync(out, PNG.sync.write(a));
