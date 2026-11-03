// task-pool-04: Zulrah's swamp puddle ripples, scripted (owner 2026-11-03: "the puddle needs to have some ripples" → "i want
// you to do the ripples"). The approved puddle (RD row 118, no outline) stays exactly as it is; on top, thin ripple arcs in
// the puddle's own mid tones widen from the two spots where Zulrah's body enters the water (belly and tail, measured on
// the still placed as in room-boss-base-mock.mjs), fade and vanish — the two half a loop apart so the water never stands
// still. Only the front half of each ring (the back half is behind the body), only on the puddle's inner pixels (the rim is
// untouched). Grows about half a pixel a frame (owner: big pixel steps read as "blocky").
// → a horizontal strip of <frames> frames, same size as the puddle.
// Usage: node scripts/zulrah-ripples.mjs <puddle.png> <out-strip.png> [frames=16]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, nArg = '16'] = process.argv.slice(2);
const N = +nArg, p = PNG.sync.read(fs.readFileSync(src)), W = p.width, H = p.height;
const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && p.data[(y * W + x) * 4 + 3] > 0;
const inner = (x, y) => op(x, y) && op(x + 1, y) && op(x - 1, y) && op(x, y + 1) && op(x, y - 1);
const EMITTERS = [{ x: 14, y: 7, phase: 0 }, { x: 42, y: 7, phase: 0.5 }];   // belly, tail (puddle px)
const R0 = 3, R1 = 13, ASPECT = 0.38;
const TONES = [[0x7a, 0x78, 0x53], [0x46, 0x64, 0x4d]];          // fresh ring, then the dimmer teal glint
const o = new PNG({ width: W * N, height: H });
for (let f = 0; f < N; f++) {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) o.data.set(p.data.subarray((y * W + x) * 4, (y * W + x) * 4 + 4), (y * o.width + f * W + x) * 4);
  for (const e of EMITTERS) {
    const t = (f / N + e.phase) % 1, rx = R0 + (R1 - R0) * t, ry = Math.max(1.5, rx * ASPECT);
    const tone = TONES[t < 0.55 ? 0 : 1], seen = new Set();
    for (let a = 0; a <= 360; a++) {
      const ang = (a / 360) * Math.PI, x = Math.round(e.x + Math.cos(ang) * rx), y = Math.round(e.y + Math.sin(ang) * ry), k = `${x},${y}`;
      if (seen.has(k) || !inner(x, y)) continue;
      seen.add(k);
      if (t > 0.75 && (x + y) % 2) continue;                       // the last stretch: every other pixel, so it fades out
      o.data.set([...tone, 255], (y * o.width + f * W + x) * 4);
    }
  }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${N} frames of ${W} × ${H}; arcs r ${R0}→${R1} px, ${((R1 - R0) / N).toFixed(2)} px a frame`);
