// A breathing bob that moves the head and body as ONE block (team-characters-roster, Awowogei 2026-10-19 — owner: "the idle
// animation should still have the body and head move up and down, the issue was previously that … his head would expand
// and shorten"). Every row above the split row moves up by the frame's offset; the split row repeats to fill the gap (the
// legs straighten by 1 px), the feet stay planted. The take's own pixels, moved whole; nothing redrawn.
// Usage: node scripts/hero-bob.mjs <in sheet> <out sheet> <splitRow> <offset per frame, e.g. 0,0,1,1,1,1,0,0>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, splitArg, offArg] = process.argv.slice(2);
const F = 64, a = PNG.sync.read(fs.readFileSync(src)), b = PNG.sync.read(fs.readFileSync(src));
const split = Number(splitArg), offs = offArg.split(',').map(Number);
const px = (img, f, x, y) => ((Math.floor(f / 4) * F + y) * img.width + (f % 4) * F + x) * 4;
offs.forEach((up, f) => {
  for (let y = 0; y < split; y++) for (let x = 0; x < F; x++) {
    const sy = Math.min(split, y + up), d = px(b, f, x, y), s = px(a, f, x, sy);
    for (let k = 0; k < 4; k++) b.data[d + k] = a.data[s + k];
  }
});
fs.writeFileSync(out, PNG.sync.write(b));
console.log('bob', offs.join(','), 'above row', split);
