// Sir Amik Varze (team-characters-roster, 2026-10-19): asked to keep "the thin silver circlet on his head", RD's walk drew a
// floating halo ring above it in frames 1–7, touching the hair (so hero-detached-clear keeps it). Per frame: everything above
// the hair's top row (first row with dark-brown hair inside the head columns) is cleared, and light pixels (avg ≥ 180) on
// that top row too. The circlet sits lower, on the forehead, and stays. Nothing redrawn.
// Usage: node scripts/hero-halo-clear.mjs <sheet> <out> [headX0,headX1=24,40]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, hxArg = '24,40'] = process.argv.slice(2);
const F = 64, a = PNG.sync.read(fs.readFileSync(src)), cols = a.width / F, [hx0, hx1] = hxArg.split(',').map(Number);
for (let f = 0; f < cols * (a.height / F); f++) {
  const ox = (f % cols) * F, oy = Math.floor(f / cols) * F, px = (x, y) => ((oy + y) * a.width + ox + x) * 4;
  let top = -1;
  for (let y = 0; y < F && top < 0; y++) for (let x = hx0; x <= hx1; x++) {
    const i = px(x, y), [r, g, b, al] = a.data.subarray(i, i + 4);
    if (al && r < 120 && r > b && g > b && r - b > 25) { top = y; break; }
  }
  let n = 0;
  for (let y = 0; y <= top; y++) for (let x = 0; x < F; x++) {
    const i = px(x, y); if (!a.data[i + 3]) continue;
    if (y < top || (a.data[i] + a.data[i + 1] + a.data[i + 2]) / 3 >= 180) { a.data[i + 3] = 0; n++; }
  }
  console.log(`frame ${f}: hair top row ${top}, ${n} px cleared`);
}
fs.writeFileSync(out, PNG.sync.write(a));
