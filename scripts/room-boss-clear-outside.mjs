// task-pool-04 (.claude/skills/room-boss-sprite): clears what RD paints AROUND a boss in some idle frames — Callisto idle take 1
// (PROMPTS 171; run with grow 1): a grey smoke cloud over it in frames 4–5 and red specks beside it in frames 6–8. The allowed area is the union
// of the clean frames' silhouettes, widened by <grow> px for the motion; every pixel outside it is cleared, in every frame.
// The boss's own pixels are not changed.
// Usage: node scripts/room-boss-clear-outside.mjs <sheet.png> <fw> <fh> <clean frames, 1-based, e.g. 1,2,3> <grow> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, cleanArg, growArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, grow = +growArg, cols = s.width / fw, n = cols * (s.height / fh);
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const keep = new Uint8Array(fw * fh);
for (const c of cleanArg.split(',').map((v) => +v - 1)) for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
  if (s.data[at(c, x, y) + 3] < 128) continue;
  for (let dy = -grow; dy <= grow; dy++) for (let dx = -grow; dx <= grow; dx++) {
    const X = x + dx, Y = y + dy;
    if (X >= 0 && Y >= 0 && X < fw && Y < fh && dx * dx + dy * dy <= grow * grow) keep[Y * fw + X] = 1;
  }
}
for (let f = 0; f < n; f++) {
  let cleared = 0;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) if (!keep[y * fw + x] && s.data[at(f, x, y) + 3] > 0) { s.data.fill(0, at(f, x, y), at(f, x, y) + 4); cleared++; }
  console.log(`frame ${f + 1}: ${cleared} px cleared`);
}
fs.writeFileSync(out, PNG.sync.write(s));
