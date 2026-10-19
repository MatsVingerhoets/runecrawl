// Durial321 (team-characters-roster; owner 2026-10-19: "the hat must not change at all"): RD's idle/walk keep the crown's
// shape but shift a few of its pixels per frame. Every frame gets the reference crown 1:1 instead — the take's own pixels,
// moved with the head (offset = the frame's green bbox top-left vs the reference's), nothing redrawn.
// Usage: node scripts/hero-hat-stamp.mjs <ref.png (64×64 still or a sheet)> <refFrame> <in sheet> <out sheet>
// OFFSET="f:dx,dy;…" places the crown by hand where RD's own crown sat wrong on the head (owner: "in one of the frames the hat
// jumps up a bit" — Durial idle frame 3: RD lifted hair + crown 2 px more than the face; the crown goes 8 px above the eyes as in every other frame)
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [refP, refF, src, out] = process.argv.slice(2);
const F = 64, ref = PNG.sync.read(fs.readFileSync(refP)), a = PNG.sync.read(fs.readFileSync(src));
const px = (img, f, x, y) => ((Math.floor(f / 4) * F + y) * img.width + (f % 4) * F + x) * 4;
const green = (img, f, x, y) => { const i = px(img, f, x, y); const d = img.data; return d[i + 3] && d[i + 1] > d[i] + 40 && d[i + 1] > d[i + 2] + 40; };
const dark = (img, f, x, y) => { const i = px(img, f, x, y); const d = img.data; return d[i + 3] && d[i] + d[i + 1] + d[i + 2] < 60; };
const olive = (img, f, x, y) => { const i = px(img, f, x, y); const d = img.data; return d[i + 3] && d[i + 1] > d[i + 2] + 15 && d[i + 1] >= d[i] - 5 && d[i] < 110; };
const bbox = (img, f) => { let x0 = 99, y0 = 99, x1 = -1, y1 = -1;
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) if (green(img, f, x, y)) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0, y0, x1, y1 }; };
// the crown: green + olive shade pixels in its bbox, plus the dark outline around them (rows from one above the top to the bottom)
const hatMask = (img, f) => { const b = bbox(img, f), m = [];
  for (let y = b.y0 - 1; y <= b.y1; y++) for (let x = b.x0 - 1; x <= b.x1 + 1; x++) {
    if (y < 0 || x < 0 || x >= F) continue;
    if (green(img, f, x, y) || (olive(img, f, x, y) && y <= b.y1)) { m.push([x, y]); continue; }
    if (dark(img, f, x, y) && (y <= b.y0 + 2 || [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dy]) => green(img, f, x + dx, y + dy)))) m.push([x, y]); // outline: round the green, and the points' tips
  }
  return { b, m }; };
const R = hatMask(ref, +refF);
for (let f = 0; f < 8; f++) {
  const own = hatMask(a, f); let dx = own.b.x0 - R.b.x0, dy = own.b.y0 - R.b.y0;
  const ov = (process.env.OFFSET ?? '').split(';').find((t) => t && +t.split(':')[0] === f); if (ov) [dx, dy] = ov.split(':')[1].split(',').map(Number);
  for (const [x, y] of own.m) a.data[px(a, f, x, y) + 3] = 0; // the frame's own crown out
  for (const [x, y] of R.m) { const s = px(ref, +refF, x, y), d = px(a, f, x + dx, y + dy); for (let c = 0; c < 4; c++) a.data[d + c] = ref.data[s + c]; }
  // RD's old crown tips left above the stamped crown's band (its top 3 rows, 2 px around) are not head: cleared
  { const S = new Set(R.m.map(([x, y]) => `${x + dx},${y + dy}`)), top = R.b.y0 - 1 + dy;
    for (let y = Math.max(0, top - 3); y < top + 4; y++) for (let x = Math.max(0, R.b.x0 - 3 + dx); x <= Math.min(F - 1, R.b.x1 + 3 + dx); x++)
      if (!S.has(`${x},${y}`)) a.data[px(a, f, x, y) + 3] = 0; }
  // any pixel of the old crown left uncovered and now hanging under/inside the head: take the colour below it
  for (const [x, y] of own.m) { const i = px(a, f, x, y); if (a.data[i + 3]) continue;
    const below = px(a, f, x, y + 1), above = px(a, f, x, y - 1);
    if (a.data[above + 3] && a.data[below + 3]) for (let c = 0; c < 4; c++) a.data[i + c] = a.data[below + c]; }
  console.log('frame', f, 'offset', dx, dy, 'own', own.m.length, 'ref', R.m.length);
}
fs.writeFileSync(out, PNG.sync.write(a));
