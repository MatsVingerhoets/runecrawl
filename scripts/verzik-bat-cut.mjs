// board-plates-and-bosses: Verzik's defeat — the bat she leaves as. RD's destroy take 2 (PROMPTS 244) never let her collapse,
// but it drew a clean flapping bat over her: frames 3, 7 and 6 (wings wide, half, folded — the ones where it does not touch
// her) are cut out (the topmost connected shape) into a strip
// of 44 × 18 cells, bottom-centred; played 0-1-2-1. RD's own pixels, nothing redrawn.
// Usage: node scripts/verzik-bat-cut.mjs <destroy sheet> <out strip.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [inp, out] = process.argv.slice(2), s = PNG.sync.read(fs.readFileSync(inp)), W = 128, H = 128, C = s.width / W, CW = 44, CH = 18, FR = [2, 6, 5];
const o = new PNG({ width: CW * FR.length, height: CH });
FR.forEach((f, n) => {
  const ox = (f % C) * W, oy = Math.floor(f / C) * H, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && s.data[((oy + y) * s.width + ox + x) * 4 + 3] > 40;
  let seed = -1; for (let y = 0; y < H && seed < 0; y++) for (let x = 0; x < W; x++) if (on(x, y)) { seed = y * W + x; break; }
  const seen = new Set([seed]), st = [seed]; let x0 = W, x1 = 0, y0 = H, y1 = 0;
  while (st.length) { const q = st.pop(), x = q % W, y = (q - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, r = Y * W + X; if (on(X, Y) && !seen.has(r)) { seen.add(r); st.push(r); } } }
  const w = x1 - x0 + 1, h = y1 - y0 + 1; console.log(`frame ${f + 1}: bat ${w} × ${h} at (${x0}, ${y0}), ${seen.size} px`);
  for (const q of seen) { const x = q % W, y = (q - x) / W, X = n * CW + Math.floor((CW - w) / 2) + x - x0, Y = CH - h + y - y0; if (X >= n * CW && X < (n + 1) * CW && Y >= 0) s.data.copy(o.data, (Y * o.width + X) * 4, ((oy + y) * s.width + ox + x) * 4, ((oy + y) * s.width + ox + x) * 4 + 4); }
});
fs.writeFileSync(out, PNG.sync.write(o));
