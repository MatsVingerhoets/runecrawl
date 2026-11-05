// task-pool-04 (.claude/skills/room-boss-sprite): small scripted pixel fixes on a shrunk room-boss still (owner 2026-11-05).
// k_centroid averages 1-px details away and fills see-through holes with its white halo: Dharok at 70 % "lost his white
// eyes" (RD's eyes, 3 px of #fff8ff in the visor, put back at the scaled spots), Araxxor at 55 % showed white pixels where
// RD's still has a tiny gap in the body ("without the white pixels"). Each fix is `x,y=<hex>` (that pixel set to the colour)
// or `white=fill` (every near-white pixel takes the commonest colour among its non-white neighbours). Nothing else changes.
// Usage: node scripts/room-boss-pixel-fix.mjs <in.png> <out.png> <x,y=hex | white=fill> …
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out, ...fixes] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), W = s.width, H = s.height;
const at = (x, y) => (y * W + x) * 4;
const white = (x, y) => { const i = at(x, y); return s.data[i + 3] >= 128 && s.data[i] > 200 && s.data[i + 1] > 200 && s.data[i + 2] > 200; };
for (const fix of fixes) {
  const [where, what] = fix.split('=');
  if (where === 'white') {
    const src = Buffer.from(s.data), todo = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (white(x, y)) todo.push([x, y]);
    for (const [x, y] of todo) {
      const n = new Map();
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const X = x + dx, Y = y + dy;
        if ((dx || dy) && X >= 0 && Y >= 0 && X < W && Y < H && src[at(X, Y) + 3] >= 128 && !white(X, Y)) {
          const k = src.subarray(at(X, Y), at(X, Y) + 4).toString('hex'); n.set(k, (n.get(k) ?? 0) + 1);
        }
      }
      const best = [...n].sort((a, b) => b[1] - a[1])[0];
      if (best) s.data.set(Buffer.from(best[0], 'hex'), at(x, y));
    }
    console.log(`white: ${todo.length} px filled from their neighbours`);
  } else {
    const [x, y] = where.split(',').map(Number);
    s.data.set([...Buffer.from(what, 'hex'), 255], at(x, y));
    console.log(`${x},${y} → #${what}`);
  }
}
fs.writeFileSync(out, PNG.sync.write(s));
