// The approved still's whole head (hat + head + ears + eyes) copied into every frame as ONE rigid block, placed by the
// white eye pixel (team-characters-roster, Awowogei 2026-10-19 — owner: "his head is moving over the hat in a few frames":
// the hat had been stamped on its own, matched to the face only roughly). The still's own pixels; nothing redrawn.
// Where the still is transparent inside the box, the frame is cleared too (left of x ≤ clearMaxX) so nothing RD drew
// pokes out from under the head; further right the frame's own pixels stay (the tail swings in there).
// Usage: node scripts/hero-head-stamp.mjs <sheet> <still64> <out> <x0,y0,x1,y1 (still coords)> <clearMaxX>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, stillP, out, boxArg, clearArg] = process.argv.slice(2);
const F = 64, a = PNG.sync.read(fs.readFileSync(src)), st = PNG.sync.read(fs.readFileSync(stillP));
const [x0, y0, x1, y1] = boxArg.split(',').map(Number), clearMax = Number(clearArg), cols = a.width / F;
const eye = (img, ox, oy) => { for (let y = 20; y < 40; y++) for (let x = 22; x < 36; x++) { const i = ((oy + y) * img.width + ox + x) * 4; if (img.data[i + 3] && img.data[i] >= 250 && img.data[i + 1] >= 250) return [x, y]; } return null; };
const [ex, ey] = eye(st, 0, 0);
for (let f = 0; f < cols * (a.height / F); f++) {
  const ox = (f % cols) * F, oy = Math.floor(f / cols) * F, e = eye(a, ox, oy);
  if (!e) throw new Error(`frame ${f}: no eye white`);
  const dx = e[0] - ex, dy = e[1] - ey;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const s = (y * st.width + x) * 4, tx = x + dx, ty = y + dy; if (tx < 0 || ty < 0 || tx >= F || ty >= F) continue;
    const d = ((oy + ty) * a.width + ox + tx) * 4;
    if (st.data[s + 3]) for (let k = 0; k < 4; k++) a.data[d + k] = st.data[s + k];
    else if (x <= clearMax) a.data[d + 3] = 0;
  }
  console.log(`frame ${f}: head at ${dx},${dy}`);
}
fs.writeFileSync(out, PNG.sync.write(a));
