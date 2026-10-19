// A head/face block RD redraws in some frames is copied 1:1 from another frame of the same take, at the same position
// (team-characters-roster, Awowogei 2026-10-19 — owner: in the idle "only the ear is moving", in the walk "in 1 frame his
// mouth goes up"). Only for frames where the head sits at the same height; the take's own pixels, nothing redrawn.
// Usage: node scripts/hero-block-copy.mjs <in sheet> <out sheet> <from>:<to,to,…>:<x0,y0,x1,y1> [more copies …]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, ...copies] = process.argv.slice(2);
const F = 64, a = PNG.sync.read(fs.readFileSync(src));
const px = (f, x, y) => ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4;
for (const c of copies) {
  const [from, tos, box] = c.split(':'); const [x0, y0, x1, y1] = box.split(',').map(Number);
  for (const to of tos.split(',').map(Number)) {
    let n = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const s = px(+from, x, y), d = px(to, x, y);
      if (a.data.slice(s, s + 4).join() !== a.data.slice(d, d + 4).join()) n++;
      for (let k = 0; k < 4; k++) a.data[d + k] = a.data[s + k];
    }
    console.log(`frame ${from} → ${to}: ${n} px changed`);
  }
}
fs.writeFileSync(out, PNG.sync.write(a));
