// Item icons (item-icons-01, skill .claude/skills/sprites): AUTHORED 24×24 icons on the content-kit palette. The Oracle
// Eye started as a Retro Diffusion take (art/PROMPTS.md batch 12 row 1) that read fine at 48 px but fell apart at the
// modal's 120 px (5×): uneven outline, a lopsided lens, a clipped iris. Shown that large every pixel has to be deliberate,
// so the take is redrawn here as a clean symmetric lens with the same colours — the generator gave the design, the grid
// gives the pixels. Usage: node scripts/icon-kit.mjs → art/gen/ui_item_<id>_01.png + client/public/art/ui/ (24 px; the
// _m / _s sizes come from scripts/sprite-scale.mjs)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const K = { o: '#2c1f10', k: '#1e150a', w: '#443118', L: '#745c3a', m: '#8e6e2c', d: '#7a5c28', G: '#b8923c', P: '#a08c68', S: '#8c7a5c' };

function write(name, rows) {
  const W = rows[0].length, H = rows.length;
  const png = new PNG({ width: W, height: H });
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(K[ch].slice(i, i + 2), 16));
    const o = (y * W + x) * 4; png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255;
  }));
  const buf = PNG.sync.write(png);
  for (const f of [`art/gen/${name}.png`, `client/public/art/ui/${name}.png`]) fs.writeFileSync(f, buf);
  console.log('wrote', name, W, H);
}

// Oracle Eye: a 24-wide lens (rows 5–18), gold iris with a tall slit pupil, pale sandstone sclera in the corners, a brown
// upper lid with a worn-gold rim, one glint upper-left of the iris.
const eye = () => {
  const W = 24, H = 24, top = 4, h = 16; // lens rows top..top+h-1
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  // a true lens (vesica): two circle arcs meeting in points on the centre line — width 24, height 16
  const Ru = (11.5 * 11.5 + 64) / 16;
  const inside = (x, y) => { const dx = x - 11.5, dy = y - (top + (h - 1) / 2); const half = Math.sqrt(Math.max(0, Ru * Ru - dx * dx)) - (Ru - h / 2); return Math.abs(dy) <= half && Math.abs(dx) <= 11.5; };
  const cx = 11.5, cy = top + 7.5, R = 6.0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y)) continue;
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy);
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    if (edge) { g[y][x] = 'o'; continue; }
    const ly = y - top;
    if (ly <= 2) { g[y][x] = ly === 2 ? 'L' : 'w'; continue; } // upper lid, two tones
    if (ly === 3 && r > R) { g[y][x] = 'm'; continue; } // worn-gold rim under the lid
    if (r <= R) {
      if (r > R - 1.1) g[y][x] = 'd';           // iris edge ring
      else if (dx > 1.5 && dy > 1.5) g[y][x] = 'm'; // lower-right shade
      else g[y][x] = 'G';
      continue;
    }
    g[y][x] = ly >= 11 ? 'L' : 'S'; // sclera: sandstone shade, darker low — the gold iris stays the bright part
  }
  for (let y = top + 3; y <= top + 12; y++) for (const x of [11, 12]) g[y][x] = 'k'; // slit pupil, 2 × 10
  for (const [x, y] of [[8, top + 5], [9, top + 5], [8, top + 6]]) g[y][x] = 'P'; // glint (the only pale pixels)
  return g.map((r) => r.join(''));
};
write('ui_item_oracle_eye_01', eye());
