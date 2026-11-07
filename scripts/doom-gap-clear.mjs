// task-pool-04: Doom of Mokhaiotl idle take 2 (PROMPTS 179) — RD fills the see-through gaps between the demon and its two
// shields with pale grey in some frames (owner 2026-11-07, circled on a capture: "the red encircled spots have gray in them
// in some frames these need to be transparent"). Every pale group in the gap zone (columns 40–72, rows 17–50) whose centre is
// outside the demon's head stripe (columns 53–58) becomes transparent; the crest, the head stripe, the shields' eyes
// (outside the columns) and the staff tip (below row 50) keep their pixels.
// Usage: node scripts/doom-gap-clear.mjs <sheet.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = 112, fh = 80, cols = s.width / fw, n = cols * (s.height / fh);
const X0 = 40, X1 = 72, Y0 = 17, Y1 = 50, S0 = 53, S1 = 58;
const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
for (let f = 0; f < n; f++) {
  const at = (x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
  const pale = (x, y) => { const i = at(x, y), r = s.data[i], g = s.data[i + 1], b = s.data[i + 2], mx = Math.max(r, g, b); return s.data[i + 3] > 0 && mx > 120 && mx - Math.min(r, g, b) < 60; };
  const seen = new Uint8Array(fw * fh), clear = [];
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    if (seen[y * fw + x] || !pale(x, y)) continue;
    const group = [[x, y]]; seen[y * fw + x] = 1;
    for (let g = 0; g < group.length; g++) for (const [dx, dy] of N8) {
      const nx = group[g][0] + dx, ny = group[g][1] + dy;
      if (nx >= X0 && nx <= X1 && ny >= Y0 && ny <= Y1 && !seen[ny * fw + nx] && pale(nx, ny)) { seen[ny * fw + nx] = 1; group.push([nx, ny]); }
    }
    const cx = group.reduce((a, [gx]) => a + gx, 0) / group.length;
    if (cx < S0 || cx > S1) clear.push(...group);
  }
  for (const [x, y] of clear) s.data.writeUInt32BE(0, at(x, y));
  console.log(`frame ${f + 1}: ${clear.length} gap px cleared`);
}
fs.writeFileSync(out, PNG.sync.write(s));
