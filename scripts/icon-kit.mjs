// Item icons (item-icons-01, skill .claude/skills/sprites): AUTHORED 24×24 icons on the content-kit palette. The Oracle
// Eye started as a Retro Diffusion take (art/PROMPTS.md batch 12 row 1) that read fine at 48 px but fell apart at the
// modal's 120 px (5×): uneven outline, a lopsided lens, a clipped iris. Shown that large every pixel has to be deliberate,
// so the take is redrawn here as a clean symmetric lens with the same colours — the generator gave the design, the grid
// gives the pixels. Usage: node scripts/icon-kit.mjs → art/gen/ui_item_<id>_01.png + client/public/art/ui/ (24 px; the
// _m / _s sizes come from scripts/sprite-scale.mjs)
import fs from 'node:fs';
import { PNG } from 'pngjs';

// kit letters: o outline, k darkest, D/w dark browns, L/Q mid browns (Q lit), T/S/P sandstone shadow→light, d/m/G gold dark→light,
// R blood red accent (ember, wax), B cold blue accent (magic glow), E olive-green accent
const K = { o: '#2c1f10', k: '#1e150a', D: '#352615', w: '#443118', L: '#745c3a', Q: '#896a3e', m: '#8e6e2c', d: '#7a5c28', G: '#b8923c', P: '#a08c68', S: '#8c7a5c', T: '#7a5a38', R: '#a53f2a', r: '#9e4632', B: '#5b7d8a', E: '#5c6b3a' }; // r = the Warden's muted red (sat 0.68, kit-legal for icons)

// --- drawing helpers (24×24 grids of letters; '.' = transparent) ---
const blank = (n = 24) => Array.from({ length: n }, () => Array(n).fill('.'));
const put = (g, x, y, ch) => { if (y >= 0 && y < g.length && x >= 0 && x < g[0].length) g[y][x] = ch; };
const ellipse = (g, cx, cy, rx, ry, ch) => { for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) g[y][x] = ch; };
const rect = (g, x0, y0, x1, y1, ch) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(g, x, y, ch); };
const line = (g, x0, y0, x1, y1, ch) => { const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy, x = x0, y = y0; for (;;) { put(g, x, y, ch); if (x === x1 && y === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x += sx; } if (e2 <= dx) { err += dx; y += sy; } } };
/** Replace a colour inside a region with another (region = predicate on x, y) — for lighting passes. */
const recolor = (g, from, to, where = () => true) => { for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (g[y][x] === from && where(x, y)) g[y][x] = to; };
/** Dark outline: every opaque pixel touching transparency (4-neighbour) becomes 'o'. Call last. */
const outline = (g) => { const n = g.length, src = g.map((r) => [...r]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (src[y][x] === '.') continue; const t = (xx, yy) => yy < 0 || yy >= n || xx < 0 || xx >= n || src[yy][xx] === '.'; if (t(x - 1, y) || t(x + 1, y) || t(x, y - 1) || t(x, y + 1)) g[y][x] = 'o'; } };
const rows = (g) => g.map((r) => r.join(''));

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

// ---------------------------------------------------------------------------------------------------------------------
// Batch 1 (owner's live bag). Light top-left everywhere. Hierarchy per icon noted in its comment.

// Smoke Bomb: iron sphere (primary) low-centre, fuse curving up-right with an ember (focal), two smoke puffs drifting
// up-left (secondary) — the silhouette is sphere + fuse + puffs, not a ball.
const smokeBomb = () => {
  const g = blank();
  ellipse(g, 10, 15, 6.5, 6.5, 'L');                       // body (iron: mid brown)
  ellipse(g, 8, 13, 3.4, 3.4, 'Q');                        // lit upper-left plane
  put(g, 7, 12, 'P'); put(g, 8, 12, 'P'); put(g, 7, 13, 'P'); // hard metal specular
  recolor(g, 'L', 'w', (x, y) => x + y > 29);              // lower-right shadow
  line(g, 14, 10, 16, 8, 'L'); line(g, 16, 8, 17, 6, 'L'); line(g, 15, 10, 17, 8, 'w'); // fuse, 2 px, dark underside
  rect(g, 17, 4, 18, 5, 'r'); put(g, 18, 4, 'G');          // ember 2×2 with a gold spark
  ellipse(g, 19.5, 2.5, 2.5, 1.8, 'S'); ellipse(g, 21, 5, 1.8, 1.5, 'S'); ellipse(g, 16, 2, 1.5, 1.2, 'S'); // smoke from the ember, drifting up-right
  recolor(g, 'S', 'T', (x, y) => y >= 4 && x >= 20);       // puff undersides
  outline(g);
  return rows(g);
};

// Lockpick Set: a small iron padlock (primary — the category reads at once) with a lockpick entering the keyhole on a
// diagonal from the lower-left (focal), its lit edge pale; shackle arc above (secondary). Metal: crisp planes, hard light.
const lockpickSet = () => {
  const g = blank();
  rect(g, 8, 11, 19, 21, 'Q');                             // lock body (iron: mid brown)
  recolor(g, 'Q', 'S', (x, y) => x <= 10 || y <= 12);      // lit left + top faces
  recolor(g, 'Q', 'L', (x, y) => x >= 18 || y >= 20);      // shadow right + bottom
  ellipse(g, 13.5, 7, 5, 4.5, 'S'); ellipse(g, 13.5, 7, 3, 2.6, '.'); // shackle: 2-px arc
  rect(g, 8, 7, 19, 10, '.'); rect(g, 9, 7, 10, 10, 'S'); rect(g, 17, 7, 18, 9, 'Q'); // open below the arc; legs (right one lifted)
  recolor(g, 'S', 'Q', (x, y) => y <= 9 && x >= 15);       // shackle shadow side
  ellipse(g, 13.5, 14.5, 1.8, 1.8, 'k'); rect(g, 13, 16, 14, 18, 'k'); // keyhole: round + slot
  line(g, 1, 22, 12, 17, 'P'); line(g, 2, 23, 13, 18, 'w'); // pick into the slot: lit edge over dark underside
  put(g, 1, 23, 'w'); put(g, 0, 22, 'P');                   // handle end
  outline(g);
  return rows(g);
};

// Sealed Pouch: leather pouch body (primary) with a cinched neck and a frill above (silhouette), drawstring across the
// neck (secondary), wax seal on the front (focal, red). Soft leather shading, top-left light.
const sealedPouch = () => {
  const g = blank();
  ellipse(g, 12, 15, 8, 6.5, 'L');                         // body
  recolor(g, 'L', 'Q', (x, y) => ((x - 9) / 5) ** 2 + ((y - 13) / 3.5) ** 2 <= 1); // lit upper-left
  recolor(g, 'L', 'w', (x, y) => x + y > 31);              // lower-right shadow
  rect(g, 9, 7, 14, 9, 'L'); recolor(g, 'L', 'w', (x, y) => y === 9 && x >= 9 && x <= 14); // neck
  ellipse(g, 9.5, 5, 2.6, 2.2, 'Q'); ellipse(g, 13.5, 4.5, 2.6, 2.4, 'Q'); ellipse(g, 11.5, 6, 3.5, 1.6, 'Q'); // bunched neck: two soft lobes
  recolor(g, 'Q', 'L', (x, y) => y <= 7 && x >= 14);      // lobe shadow side
  rect(g, 8, 8, 15, 8, 'G'); put(g, 16, 9, 'G'); put(g, 17, 10, 'G'); put(g, 17, 11, 'd');   // drawstring, tail hanging right
  ellipse(g, 12, 15, 2.2, 2.2, 'r'); put(g, 11, 14, 'G');  // wax seal with a gold stamp glint
  outline(g);
  return rows(g);
};

// Skeleton Key: vertical iron key (primary) whose bow is a small skull (focal, bone tones) — eye sockets, a nose notch —
// shaft down to two teeth at the bottom-right (secondary). The skull makes the silhouette unlike the bronze key.
const skeletonKey = () => {
  const g = blank();
  ellipse(g, 11, 6, 5, 4.5, 'S');                          // skull
  rect(g, 9, 9, 13, 11, 'S');                              // jaw
  recolor(g, 'S', 'P', (x, y) => ((x - 9) / 3) ** 2 + ((y - 4) / 2.5) ** 2 <= 1); // lit crown
  recolor(g, 'S', 'T', (x, y) => x + y > 19 && y < 12);    // shadow side
  rect(g, 8, 5, 9, 6, 'k'); rect(g, 12, 5, 13, 6, 'k');    // eye sockets
  put(g, 11, 8, 'k');                                      // nose
  for (const x of [9, 11, 13]) put(g, x, 11, 'k');         // teeth gaps in the jaw
  rect(g, 10, 12, 12, 21, 'w'); line(g, 10, 12, 10, 21, 'L'); // shaft, lit left edge
  rect(g, 13, 17, 16, 18, 'w'); rect(g, 13, 20, 15, 21, 'w'); // two bits (teeth)
  put(g, 13, 17, 'L'); put(g, 13, 20, 'L');
  outline(g);
  return rows(g);
};

// Tracking Rune: a chipped stone tablet (primary) tilted slightly, with a glowing engraved rune — three prongs and a
// base, a "tracks" mark — in cold blue (focal, the only cold pixels). Stone: chunky, dull top-left light.
const trackingRune = () => {
  const g = blank();
  rect(g, 5, 3, 18, 21, 'L');                              // tablet
  for (const [x, y] of [[5, 3], [18, 3], [5, 21], [18, 21], [6, 3], [5, 4], [17, 21], [18, 20]]) put(g, x, y, '.'); // rounded corners
  put(g, 18, 4, '.'); put(g, 17, 3, '.'); put(g, 18, 5, '.'); put(g, 17, 4, '.');                        // chipped top-right corner
  recolor(g, 'L', 'Q', (x, y) => x <= 8 || y <= 5);        // lit left and top faces
  recolor(g, 'L', 'w', (x, y) => x >= 16 || y >= 19);      // shadow right and bottom
  put(g, 7, 17, 'w'); put(g, 8, 18, 'w'); put(g, 14, 7, 'Q'); // two chips on the face
  line(g, 11, 7, 11, 17, 'B'); line(g, 8, 9, 11, 13, 'B'); line(g, 14, 9, 11, 13, 'B'); // rune: stem + two arms
  rect(g, 9, 17, 13, 17, 'B');                             // base stroke
  put(g, 11, 7, 'P'); put(g, 11, 8, 'P');                  // rune's bright tip (glow core)
  outline(g);
  return rows(g);
};

write('ui_item_smoke_bomb_01', smokeBomb());
write('ui_item_lockpick_set_01', lockpickSet());
write('ui_item_sealed_pouch_01', sealedPouch());
write('ui_item_skeleton_key_01', skeletonKey());
write('ui_item_tracking_rune_01', trackingRune());

