// task-pool-04: Doom of Mokhaiotl idle take 2 (PROMPTS 179) — RD left the shields' pale eyes out of frame 4, so they blink
// (owner: "flashing grey spots"). Frame 5's eye pixels (pale, inside each shield's eye box) go into frame 4 one row higher
// (RD's shields sit 1 px higher in frame 4), only onto opaque pixels.
// Usage: node scripts/doom-eyes-fix.mjs <sheet.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = 112, fh = 80, cols = 2;
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const pale = (i) => { const r = s.data[i], g = s.data[i + 1], b = s.data[i + 2], mx = Math.max(r, g, b); return s.data[i + 3] > 0 && mx > 120 && mx - Math.min(r, g, b) < 60; };
let c = 0;
for (const [x0, x1] of [[18, 45], [67, 96]]) for (let y = 24; y < 46; y++) for (let x = x0; x <= x1; x++) {
  const i = at(4, x, y), t = at(3, x, y - 1);
  if (!pale(i) || s.data[t + 3] === 0) continue;
  s.data.copy(s.data, t, i, i + 4); c++;
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`${c} eye px from frame 5 into frame 4 → ${out}`);
