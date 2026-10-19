// Awowogei (team-characters-roster, owner 2026-10-19: "there is also hanging some black stuff on his hat, this needs to go
// too"): RD's dark band down the right side of the tall hat (the "second tail" in the animations) is cleared — in the still
// and in every animation frame, moved with the head (offset = the frame's white eye row vs the still's row 31).
// Cleared (still coords): x 35–38 on rows 12–25 (the hook above the hat + the strand down to the ear) and x 34 on rows 16–25
// (the strand's first column beside the hat); the hat's purple rim (x ≤ 34, row 15), its top spikes and the ear stay.
// KEEP=f:x,y;… (frame coords) keeps tail pixels the band area overlaps (walk frame 6: the tail curl's left end, 37–38,26)
// Usage: node scripts/hero-awowogei-band.mjs <in png (still or sheet)> <out png>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out] = process.argv.slice(2);
const F = 64, a = PNG.sync.read(fs.readFileSync(src)), frames = (a.width / F) * (a.height / F);
const keep = new Set((process.env.KEEP || '').split(';').filter(Boolean));
const px = (f, x, y) => ((Math.floor(f / (a.width / F)) * F + y) * a.width + (f % (a.width / F)) * F + x) * 4;
for (let f = 0; f < frames; f++) {
  let eye = -1;
  for (let y = 20; y < 40 && eye < 0; y++) for (let x = 24; x < 34; x++) { const i = px(f, x, y); if (a.data[i + 3] && a.data[i] >= 250 && a.data[i + 1] >= 250) { eye = y; break; } }
  if (eye < 0) throw new Error(`frame ${f}: no eye white found`);
  const dy = eye - 31; let n = 0;
  for (let y = 12; y <= 25; y++) for (let x = 34; x <= 38; x++) { // x ≤ 38: the band never reaches past it; the walk swings the tail up to x 39–40 (owner: "a piece of his tail dissapears")
    if (x === 34 && y < 16) continue;
    if (keep.has(`${f}:${x},${y + dy}`)) continue;
    const i = px(f, x, y + dy); if (a.data[i + 3]) { a.data[i + 3] = 0; n++; }
  }
  console.log(`frame ${f}: eye row ${eye} (dy ${dy}), ${n} px cleared`);
}
fs.writeFileSync(out, PNG.sync.write(a));
