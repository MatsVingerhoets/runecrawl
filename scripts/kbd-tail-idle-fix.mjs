// task-pool-04: KBD idle take 2 — in frames 4–8 RD swings the tail down and uncurls it (owner 2026-11-04: "the kbd looks
// good except for its tail, can you fix the downward movement is curling strange"). Frames 1–3 keep the curl with a small
// sway, so frames 4–8 get the tail of a curled frame (beyond column BASE: only tail there) moved to their own base height —
// RD lifts the tail's base 1–6 px in those frames, the curl rides along. The source order 3, 2, 2, 1, 1 walks the sway back
// to frame 1, so the loop closes. Rest of each frame (body, heads, wings) stays RD's.
// Usage: node scripts/kbd-tail-idle-fix.mjs <rd sheet> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out] = process.argv.slice(2);
const FW = 120, FH = 80, BASE = 90, TOP = 30, SRC = [0, 1, 2, 2, 1, 1, 0, 0];
const s = PNG.sync.read(fs.readFileSync(src)), C = s.width / FW, o = PNG.sync.read(fs.readFileSync(src));
const at = (f, x, y) => ((Math.floor(f / C) * FH + y) * s.width + (f % C) * FW + x) * 4;
const top = (f) => { for (let y = TOP; y < FH; y++) if (s.data[at(f, BASE, y) + 3] > 127) return y; return -1; };
for (let f = 0; f < 8; f++) {
  const g = SRC[f]; if (g === f) continue;
  const dy = top(f) - top(g);
  for (let y = TOP; y < FH; y++) for (let x = BASE; x < FW; x++) o.data.fill(0, at(f, x, y), at(f, x, y) + 4);
  for (let y = TOP; y < FH; y++) for (let x = BASE; x < FW; x++) {
    const i = at(g, x, y); if (s.data[i + 3] <= 127 || y + dy < TOP || y + dy >= FH) continue;
    s.data.copy(o.data, at(f, x, y + dy), i, i + 4);
  }
  console.log(`frame ${f + 1}: tail of frame ${g + 1}, moved ${dy} px`);
}
fs.writeFileSync(out, PNG.sync.write(o));
