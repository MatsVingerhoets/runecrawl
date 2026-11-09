// task-pool-04 (.claude/skills/room-boss-sprite): an RD idle sheet's 8 frames side by side at k× on the floor colour, plus
// each frame's content box and lowest pixel per column band — for the frame-by-frame check (feet planted, parts kept).
// Usage: node scripts/room-boss-idle-grid.mjs <sheet.png> <fw> <fh> <k> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, kArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, k = +kArg, cols = s.width / fw, n = cols * (s.height / fh);
const o = new PNG({ width: n * (fw * k + 6), height: fh * k });
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
for (let f = 0; f < n; f++) {
  let b = [1e9, 1e9, -1, -1];
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (s.data[at(f, x, y) + 3]) b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)];
  console.log(`frame ${f + 1}: box ${b[0]}–${b[2]} × ${b[1]}–${b[3]} (${b[2] - b[0] + 1} × ${b[3] - b[1] + 1})`);
  for (let y = 0; y < fh * k; y++) for (let x = 0; x < fw * k; x++) {
    const i = at(f, Math.floor(x / k), Math.floor(y / k)), d = (y * o.width + f * (fw * k + 6) + x) * 4, a = s.data[i + 3] / 255;
    const bg = [90, 70, 50];
    for (let c = 0; c < 3; c++) o.data[d + c] = Math.round(s.data[i + c] * a + bg[c] * (1 - a));
    o.data[d + 3] = 255;
  }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`→ ${out}`);
