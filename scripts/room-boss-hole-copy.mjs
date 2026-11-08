// task-pool-04 (.claude/skills/room-boss-sprite): a see-through gap RD keeps open in most idle frames but fills in a few —
// Shellbane Gryphon (owner 2026-11-08, "the brown spot on his head should stay, in one frame it dissapears and in 2 frames
// it becomes gray"): the gap between the white face and the head's top outline shows the floor (the "brown spot"); in
// frames 4 and 6 RD fills it with grey. For each "<target>:<donor>" pair (1-based frames, same head offset), every pixel
// that is transparent in the donor inside <x0-x1,y0-y1> is cleared in the target, unless it is outline-dark in the target.
// Removes only; nothing is drawn.
// Usage: node scripts/room-boss-hole-copy.mjs <sheet.png> <fw> <fh> <x0-x1,y0-y1> "<target:donor> …" <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, boxArg, listArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw;
const [[x0, x1], [y0, y1]] = boxArg.split(',').map((r) => r.split('-').map(Number));
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
for (const pair of listArg.trim().split(/\s+/)) {
  const [t, d] = pair.split(':').map((n) => +n - 1); let n = 0;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = at(t, x, y);
    if (s.data[at(d, x, y) + 3] || !s.data[i + 3] || s.data[i] + s.data[i + 1] + s.data[i + 2] < 60) continue;
    s.data.writeUInt32BE(0, i); n++;
  }
  console.log(`frame ${t + 1}: ${n} px cleared (frame ${d + 1}'s gap)`);
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`→ ${out}`);
