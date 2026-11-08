// task-pool-04 (.claude/skills/room-boss-sprite): set single pixels in an idle sheet to a colour RD already uses there —
// for a one-pixel part RD drops or greys out in some frames (Shellbane Gryphon, owner 2026-11-08: "the brown spot on his head
// should stay, in one frame it dissapears and in 2 frames it becomes gray"). Frame-local coordinates, 1-based frames.
// Usage: node scripts/room-boss-pixel-set.mjs <sheet.png> <fw> <fh> "<frame:x,y:rrggbb> …" <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, listArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw;
for (const item of listArg.trim().split(/\s+/)) {
  const [fArg, xy, hex] = item.split(':'), f = +fArg - 1, [x, y] = xy.split(',').map(Number);
  const i = ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4, was = [...s.data.subarray(i, i + 4)];
  s.data[i] = parseInt(hex.slice(0, 2), 16); s.data[i + 1] = parseInt(hex.slice(2, 4), 16); s.data[i + 2] = parseInt(hex.slice(4, 6), 16); s.data[i + 3] = 255;
  console.log(`frame ${f + 1} (${x},${y}): ${was.slice(0, 3).join('/')} → #${hex}`);
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`→ ${out}`);
