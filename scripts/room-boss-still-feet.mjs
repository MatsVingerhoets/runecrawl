// task-pool-04 (.claude/skills/room-boss-sprite): feet that must stay planted — Dusk idle (PROMPTS 172; owner 2026-11-05:
// "dusk is stomping on the floor which is weird"): take 2, asked for still legs, still lifts a foot in frames 6–8. Every frame
// takes the reference frame's rows from <y0> down (the shins and feet, cut where the legs are thinnest), so the feet stand
// still; above <y0> each frame stays RD's own (breathing, the flaming wing). As on Zilyana's idle take 2 (frame 1's legs).
// Usage: node scripts/room-boss-still-feet.mjs <sheet.png> <fw> <fh> <y0> <ref frame, 1-based> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, y0Arg, refArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, y0 = +y0Arg, ref = +refArg - 1;
const cols = s.width / fw, n = cols * (s.height / fh), src = Buffer.from(s.data);
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
for (let f = 0; f < n; f++) {
  if (f === ref) continue;
  let changed = 0;
  for (let y = y0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (src.readUInt32BE(at(f, x, y)) !== src.readUInt32BE(at(ref, x, y))) changed++;
    src.copy(s.data, at(f, x, y), at(ref, x, y), at(ref, x, y) + 4);
  }
  console.log(`frame ${f + 1}: ${changed} px below row ${y0} from frame ${ref + 1}`);
}
fs.writeFileSync(out, PNG.sync.write(s));
