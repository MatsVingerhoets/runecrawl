// task-pool-04 (.claude/skills/room-boss-sprite): close an RD idle's loop with in-between frames made from its own frames —
// Amoxliatl (owner 2026-11-07: "its weird that its going backwards. are you able to add a frame or 2 with inbetweens of the
// first and last one"): from frame 8 to frame 1 her body rises 3 rows at once (every other step ≤ 2). RD has no in-between
// style (its animations only take one start frame), so the bridge frames are RD's frames moved whole, up or down: e.g.
// "8:-1,1:1" appends frame 8 one row up and frame 1 one row down, so the rise runs 8 → 8↑1 → 1↓1 → 1 in steps of ~1 row.
// Usage: node scripts/room-boss-loop-bridge.mjs <sheet.png> <fw> <fh> <frame:dy,frame:dy,…> <out.png>   (dy < 0 = up)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, spec, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw, n = cols * (s.height / fh);
const extra = spec.split(',').map((p) => p.split(':').map(Number));
const total = n + extra.length, rows = Math.ceil(total / cols), o = new PNG({ width: s.width, height: rows * fh });
const frames = [...Array.from({ length: n }, (_, f) => [f + 1, 0]), ...extra];
frames.forEach(([src, dy], k) => {
  const f = src - 1;
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    const ty = y + dy; if (ty < 0 || ty >= fh) continue;
    const si = ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
    s.data.copy(o.data, ((Math.floor(k / cols) * fh + ty) * o.width + (k % cols) * fw + x) * 4, si, si + 4);
  }
});
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${total} frames: ${frames.map(([f, dy]) => (dy ? `${f}${dy < 0 ? '↑' : '↓'}${Math.abs(dy)}` : f)).join(' ')} → ${out}`);
