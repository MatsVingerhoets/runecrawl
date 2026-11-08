// task-pool-04 (.claude/skills/room-boss-sprite): fill see-through holes (transparent pixels not reachable from the frame
// border, 4-connected) inside a box with one colour, in every frame of an idle sheet. Shellbane Gryphon (owner 2026-11-08:
// "fill that gap now with his lighter color so it matches the rest of its head"): the gap between the white face and the
// head's top outline → the face colour.
// Usage: node scripts/room-boss-fill-holes.mjs <sheet.png> <fw> <fh> <x0-x1,y0-y1> <rrggbb> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, boxArg, hex, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw, frames = cols * (s.height / fh);
const [[x0, x1], [y0, y1]] = boxArg.split(',').map((r) => r.split('-').map(Number));
const rgb = [0, 2, 4].map((o) => parseInt(hex.slice(o, o + 2), 16));
for (let f = 0; f < frames; f++) {
  const at = (x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
  const seen = new Uint8Array(fw * fh), q = [];
  for (let x = 0; x < fw; x++) q.push([x, 0], [x, fh - 1]);
  for (let y = 0; y < fh; y++) q.push([0, y], [fw - 1, y]);
  while (q.length) {
    const [x, y] = q.pop();
    if (x < 0 || y < 0 || x >= fw || y >= fh || seen[y * fw + x] || s.data[at(x, y) + 3]) continue;
    seen[y * fw + x] = 1; q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  let n = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    if (s.data[at(x, y) + 3] || seen[y * fw + x]) continue;
    const i = at(x, y); s.data[i] = rgb[0]; s.data[i + 1] = rgb[1]; s.data[i + 2] = rgb[2]; s.data[i + 3] = 255; n++;
  }
  console.log(`frame ${f + 1}: ${n} px filled`);
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`→ ${out}`);
