// King Roald (team-characters-roster): RD redraws the crown a little differently every frame and paints white wisps
// above it in the idle. Like Durial321's crown (owner: "the hat must not change at all"), the approved still's crown is
// copied 1:1 into every frame — moved with the head, found by matching the still's face + beard block — and everything
// above it is cleared. The take's own pixels; nothing redrawn.
// Usage: node scripts/hero-crown-stamp.mjs <sheet> <still64> <out> <crown x0,y0,x1,y1> <face x0,y0,x1,y1>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, stillP, out, crownArg, faceArg] = process.argv.slice(2);
const F = 64, a = PNG.sync.read(fs.readFileSync(src)), st = PNG.sync.read(fs.readFileSync(stillP));
const [cx0, cy0, cx1, cy1] = crownArg.split(',').map(Number), [fx0, fy0, fx1, fy1] = faceArg.split(',').map(Number);
const px = (f, x, y) => ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4;
const sp = (x, y) => (y * st.width + x) * 4;
const diff = (i, j) => Math.abs(a.data[i] - st.data[j]) + Math.abs(a.data[i + 1] - st.data[j + 1]) + Math.abs(a.data[i + 2] - st.data[j + 2]) + Math.abs(a.data[i + 3] - st.data[j + 3]);
for (let f = 0; f < 8; f++) {
  let best = null;
  for (let dy = -10; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    let e = 0;
    for (let y = fy0; y <= fy1; y++) for (let x = fx0; x <= fx1; x++) e += diff(px(f, x + dx, y + dy), sp(x, y));
    if (!best || e < best.e) best = { e, dx, dy };
  }
  const { dx, dy } = best;
  for (let y = 0; y < cy0 + dy; y++) for (let x = Math.max(0, cx0 - 8 + dx); x <= Math.min(F - 1, cx1 + 8 + dx); x++) a.data[px(f, x, y) + 3] = 0; // wisps above
  for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) { const d = px(f, x + dx, y + dy), s = sp(x, y); for (let c = 0; c < 4; c++) a.data[d + c] = st.data[s + c]; }
  console.log('frame', f, 'offset', dx, dy, 'face error', best.e);
}
fs.writeFileSync(out, PNG.sync.write(a));
