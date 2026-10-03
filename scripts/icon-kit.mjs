// Item icons (item-icons-01, skill .claude/skills/sprites): AUTHORED 24×24 icons on the content-kit palette. The Oracle
// Eye started as a Retro Diffusion take (art/PROMPTS.md batch 12 row 1) that read fine at 48 px but fell apart at the
// modal's 120 px (5×): uneven outline, a lopsided lens, a clipped iris. Shown that large every pixel has to be deliberate,
// so the take is redrawn here as a clean symmetric lens with the same colours — the generator gave the design, the grid
// gives the pixels. Usage: node scripts/icon-kit.mjs → art/gen/ui_item_<id>_01.png + client/public/art/ui/ (24 px; the
// _m / _s sizes come from scripts/sprite-scale.mjs)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const K = { o: '#2c1f10', k: '#1e150a', w: '#443118', L: '#745c3a', Q: '#896a3e', m: '#8e6e2c', d: '#7a5c28', G: '#b8923c', P: '#a08c68', S: '#8c7a5c', T: '#7a5a38' };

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

// Oracle Eye (skill §4, 2026-10-03 redo): a TILTED almond — rounder inner corner low-left, swept pointed outer corner
// high-right with a short tail (Egyptian eye, not an oval) — thick stone upper lid lit top-left, thin lower lid, gold iris
// partly under the upper lid (depth), tall slit pupil, one glint upper-left of the iris, sclera shadowed lower-right.
// Hierarchy: iris (primary) → lids (secondary) → glint + tail (accents). Materials: dull chunky stone lids, bright gold iris.
const eye = () => {
  const W = 24, H = 24;
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  // lid arcs as quadratic curves between the two corners; sampled per column
  const inner = [1, 13], outer = [22, 9];
  const q = (p0, c, p1, t) => (1 - t) * (1 - t) * p0 + 2 * (1 - t) * t * c + t * t * p1;
  const arcY = (ctrl, x) => { // solve t for x (monotone), return y
    let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (q(inner[0], ctrl[0], outer[0], mid) < x) lo = mid; else hi = mid; }
    const t = (lo + hi) / 2; return q(inner[1], ctrl[1], outer[1], t);
  };
  const upper = (x) => arcY([10, -2.5], x), lower = (x) => arcY([13.5, 23], x);
  const inside = (x, y) => x >= inner[0] && x <= outer[0] && y >= upper(x) - 0.5 && y <= lower(x) + 0.5;
  const cx = 12, cy = 11.5, R = 5.4;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!inside(x, y)) continue;
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
    if (edge) { g[y][x] = 'o'; continue; }
    const fromTop = y - upper(x), fromBottom = lower(x) - y;
    const lidT = x < 6 ? 1.6 : x < 17 ? 2.3 : 1.8; // upper lid a little thicker over the iris
    if (fromTop < lidT) { g[y][x] = fromTop < 1.4 && x < 15 ? 'Q' : fromTop < 1.4 ? 'L' : x > 16 ? 'w' : 'L'; continue; } // stone lid: lit top-left, dark right
    if (fromBottom < 1.3) { g[y][x] = x > 12 ? 'w' : 'L'; continue; } // thin lower lid, shadowed right
    const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy * 1.05);
    const cast = fromTop < lidT + 1.0; // the upper lid's cast shadow: one row across the opening (depth, not a pancake)
    if (r <= R) {
      if (cast) g[y][x] = 'd';
      else if (r > R - 1.0 && dx + dy > 0) g[y][x] = 'd'; // rim on the shadow side only
      else if (dx + dy > 3) g[y][x] = 'm';               // lower-right shade
      else g[y][x] = 'G';
      continue;
    }
    g[y][x] = cast ? 'T' : 'S'; // one sclera tone; the gold iris is the bright part
  }
  for (let y = 7; y <= 16; y++) for (const x of [12, 13]) if (g[y][x] !== '.' && g[y][x] !== 'o' && 'GmdP'.includes(g[y][x])) g[y][x] = 'k'; // slit pupil
    for (const [x, y] of [[9, 9], [10, 9], [9, 10]]) g[y][x] = 'P'; // glint, upper-left of the iris
  // outer-corner tail: two pixels swept down-right from the corner
  g[10][23] = 'o'; g[11][23] = 'o';
  return g.map((r) => r.join(''));
};
write('ui_item_oracle_eye_01', eye());
