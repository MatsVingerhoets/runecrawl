// Calmer walk bob (team-characters-roster, Awowogei 2026-10-19 — owner: the walk is "a bit too eccentric … less wobbly"):
// in the frames where RD lifts the whole upper body high, k torso rows are taken out and everything above them moves down
// k px — feet, stride and the take's own pixels stay; the torso is a little shorter in those frames. Each removed row is
// the one in the window that best matches its neighbours (fewest differing pixels between the rows above and below), so
// the arm, body and tail lines run on without a visible step.
// Usage: node scripts/hero-row-carve.mjs <in sheet> <out sheet> <rows to remove per frame, e.g. 0,1,3,2,0,1,2,2> <window y0,y1>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, kArg, winArg] = process.argv.slice(2);
const F = 64, a = PNG.sync.read(fs.readFileSync(src)), ks = kArg.split(',').map(Number), [w0, w1] = winArg.split(',').map(Number);
const cols = a.width / F;
ks.forEach((k, f) => {
  const ox = (f % cols) * F, oy = Math.floor(f / cols) * F;
  let rows = [...Array(F)].map((_, y) => [...Array(F)].map((_, x) => { const i = ((oy + y) * a.width + ox + x) * 4; return Uint8Array.from(a.data.subarray(i, i + 4)); })); // copies: Buffer.slice would alias the sheet
  const key = (p) => (p[3] ? p.join() : 'T'), removed = [];
  for (let n = 0; n < k; n++) {
    let best = null;
    for (let y = w0; y <= w1 - n; y++) {
      let d = 0; for (let x = 0; x < F; x++) if (key(rows[y - 1][x]) !== key(rows[y + 1][x])) d++;
      if (!best || d < best.d) best = { y, d };
    }
    rows.splice(best.y, 1); rows.unshift([...Array(F)].map(() => new Uint8Array(4))); removed.push(`${best.y}(${best.d})`);
  }
  rows.forEach((r, y) => r.forEach((p, x) => a.data.set(p, ((oy + y) * a.width + ox + x) * 4)));
  console.log(`frame ${f}: removed ${k} rows`, removed.join(' '));
});
fs.writeFileSync(out, PNG.sync.write(a));
