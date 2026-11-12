// board-plates-and-bosses (Olm, 2026-11-12): RD's background remover can punch a hole into a white body (an enclosed patch
// between arm, belly and tail came back transparent with a white rim). Fill every transparent region that does not reach the
// image border with the most common colour around it, unless that is the dark outline (a real gap) — only fills, never redraws (like scripts/zulrah-chest-fix.mjs).
// Also why it matters: room-boss-shrink.mjs clears near-white pixels that touch transparency, so one hole eats a white body.
// Usage: node scripts/room-boss-fill-holes.mjs <in.png> <out.png> [max hole px = 2000]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [inp, out, maxArg = '2000'] = process.argv.slice(2), p = PNG.sync.read(fs.readFileSync(inp)), W = p.width, H = p.height;
const clear = (q) => p.data[q * 4 + 3] <= 40, seen = new Uint8Array(W * H);
let filled = 0, holes = 0;
for (let s = 0; s < W * H; s++) {
  if (!clear(s) || seen[s]) continue;
  const st = [s], reg = []; seen[s] = 1; let border = false; const around = new Map();
  while (st.length) { const q = st.pop(), x = q % W, y = (q - x) / W; reg.push(q); if (x === 0 || y === 0 || x === W - 1 || y === H - 1) border = true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const r = Y * W + X;
      if (clear(r)) { if (!seen[r]) { seen[r] = 1; st.push(r); } } else { const c = (p.data[r * 4] << 16) | (p.data[r * 4 + 1] << 8) | p.data[r * 4 + 2]; around.set(c, (around.get(c) ?? 0) + 1); } } }
  if (border || reg.length > +maxArg) continue;
  const c = [...around.entries()].sort((a, b) => b[1] - a[1])[0][0];
  if (Math.max(c >> 16, (c >> 8) & 255, c & 255) < 60) continue; // ringed by the outline: a real gap (between arm and body), stays open
  for (const q of reg) p.data.set([c >> 16, (c >> 8) & 255, c & 255, 255], q * 4);
  holes++; filled += reg.length; console.log(`hole of ${reg.length} px at ${reg[0] % W},${Math.floor(reg[0] / W)} → #${c.toString(16).padStart(6, '0')}`);
}
fs.writeFileSync(out, PNG.sync.write(p));
console.log(`${holes} hole(s), ${filled} px filled → ${out}`);
