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
// Batch 1, second pass (owner 2026-10-03: "they all look alike … more character, easily separated, still belonging").
// Row plan (skill §4J–4O) — each icon owns a silhouette class, a material lane, a value structure and ONE accent:
//   lockpick set  — framed + diagonal · bright pale iron, hard planes · brightest body · gold pick
//   smoke bomb    — sphere + billowing cloud · dark iron · darkest body, pale smoke · red ember
//   sealed pouch  — tall soft sack · cloth folds · warm mid · green cord + red wax
//   oracle eye    — horizontal almond · stone + gold · mid · gold iris (approved)
//   skeleton key  — vertical narrow · bone over dark iron · bright skull / dark shaft · bone white
//   tracking rune — tilted pebble · stone + magic · mid-dark stone · blue rune glow
// Light top-left everywhere.

// Lockpick Set: pale iron padlock (primary, the brightest planes in the row), 2-px shackle, deep keyhole anchor; a GOLD
// pick enters the slot on a diagonal from the lower-left (focal accent). Metal lane: crisp planes, hard specular.
const lockpickSet = () => {
  const g = blank();
  rect(g, 8, 11, 19, 21, 'S');                             // body: pale iron
  recolor(g, 'S', 'P', (x, y) => x <= 10 || y <= 12);      // lit left + top planes
  recolor(g, 'S', 'T', (x, y) => x >= 18 || y >= 20);      // shadow right + bottom
  put(g, 9, 13, 'P'); put(g, 10, 13, 'P');                 // hard specular
  ellipse(g, 13.5, 7, 5, 4.5, 'S'); ellipse(g, 13.5, 7, 3, 2.6, '.'); // shackle arc
  rect(g, 8, 7, 19, 10, '.'); rect(g, 9, 7, 10, 10, 'S'); rect(g, 17, 7, 18, 9, 'T'); // open below; legs, right one lifted
  recolor(g, 'S', 'T', (x, y) => y <= 9 && x >= 15);       // shackle shadow side
  ellipse(g, 13.5, 14.5, 1.9, 1.9, 'k'); rect(g, 13, 16, 14, 18, 'k'); // keyhole: deep anchor
  line(g, 1, 21, 12, 16, 'G'); line(g, 1, 22, 12, 17, 'G'); line(g, 2, 23, 13, 18, 'd'); // gold pick: 2 px lit + dark edge
  rect(g, 0, 20, 2, 23, 'G'); put(g, 2, 23, 'd'); put(g, 1, 23, 'd'); // handle end, a small gold grip
  put(g, 13, 17, 'G'); // tip inside the slot
  outline(g);
  return rows(g);
};

// Smoke Bomb: dark iron sphere (primary — the darkest body in the row) with one sharp specular; a big pale smoke cloud
// billows up-right from the fuse (secondary, ~30 % of the icon — the silhouette is ball + cloud); red ember (accent).
const smokeBomb = () => {
  const g = blank();
  ellipse(g, 10, 16, 6.5, 6.5, 'w');                       // body, low-left
  recolor(g, 'w', 'D', (x, y) => x + y > 30);              // lower-right shadow
  ellipse(g, 8, 14, 2.6, 2.6, 'L');                        // lit plane
  put(g, 7, 13, 'P'); put(g, 8, 13, 'P'); put(g, 7, 14, 'P'); // hard specular
  line(g, 13, 11, 14, 9, 'L'); line(g, 14, 11, 15, 9, 'w'); // short fuse up-right
  // smoke: a cloud of round puffs rising above the ball, biggest in the middle — the top half of the silhouette
  ellipse(g, 15, 5, 4.2, 3.6, 'P'); ellipse(g, 19.5, 6.5, 3, 2.6, 'P'); ellipse(g, 10.5, 4.5, 3, 2.6, 'P'); ellipse(g, 15, 2, 2.4, 1.8, 'P');
  recolor(g, 'P', 'S', (x, y) => y >= 6);                  // cloud undersides
  rect(g, 14, 8, 15, 9, 'r'); put(g, 15, 8, 'G');          // ember at the fuse tip, under the cloud
  outline(g);
  return rows(g);
};

// Sealed Pouch: tall soft sack (primary, cloth lane: curved fold shadows, no hard specular), neck tied with a GREEN
// cord whose ends hang (accent 1), big red wax seal with a gold stamp (focal accent 2). Silhouette: teardrop + bunched top.
const sealedPouch = () => {
  const g = blank();
  ellipse(g, 12, 15.5, 7.5, 7, 'L');                       // body
  recolor(g, 'L', 'Q', (x, y) => ((x - 9) / 4.5) ** 2 + ((y - 13) / 4) ** 2 <= 1); // lit upper-left
  recolor(g, 'L', 'w', (x, y) => x + y > 32);              // lower-right shadow
  line(g, 7, 12, 6, 19, 'w'); line(g, 17, 11, 18, 18, 'w'); // soft fold shadows
  rect(g, 9, 6, 14, 9, 'L'); recolor(g, 'L', 'Q', (x, y) => y >= 6 && y <= 9 && x <= 10); // neck
  ellipse(g, 9.5, 4, 2.5, 2.2, 'Q'); ellipse(g, 13.5, 3.5, 2.6, 2.4, 'L'); ellipse(g, 11.5, 5.5, 3.5, 1.6, 'Q'); // bunched top
  rect(g, 8, 8, 15, 8, 'E'); rect(g, 8, 9, 15, 9, 'E'); put(g, 16, 9, 'E'); put(g, 17, 10, 'E'); put(g, 17, 11, 'E'); put(g, 7, 9, 'E'); put(g, 6, 10, 'E'); // green cord, both ends hanging
  ellipse(g, 12, 16, 2.8, 2.8, 'r'); put(g, 11, 15, 'G'); put(g, 12, 15, 'G'); put(g, 11, 16, 'G'); // wax seal, gold stamp
  outline(g);
  return rows(g);
};

// Skeleton Key: a BIG bone skull as the bow (primary, bright warm bone — the lightest mass in the row), two deep sockets
// (anchors), a GOLD shaft with a lit left edge and two chunky gold bits (secondary; owner 2026-10-03: "the key part gold,
// not the skeleton part"). Vertical, narrow silhouette.
const skeletonKey = () => {
  const g = blank();
  ellipse(g, 11.5, 6.5, 6, 5.5, 'P');                      // cranium
  rect(g, 9, 10, 14, 12, 'P');                             // jaw
  recolor(g, 'P', 'S', (x, y) => x + y > 19 && y < 13);    // shadow side (warm, soft)
  recolor(g, 'P', 'S', (x, y) => y >= 11 && y <= 12);      // jaw shade
  rect(g, 8, 5, 10, 7, 'k'); rect(g, 13, 5, 15, 7, 'k');   // eye sockets, 3×3
  put(g, 11, 8, 'k'); put(g, 12, 8, 'k');                  // nose
  for (const x of [9, 11, 13]) put(g, x, 12, 'k');         // tooth gaps
  rect(g, 9, 13, 13, 22, 'm'); line(g, 10, 13, 10, 22, 'G'); line(g, 12, 14, 12, 22, 'd'); // GOLD shaft, 5 px so the outline leaves lit / mid / dark
  rect(g, 13, 15, 19, 17, 'm'); rect(g, 13, 19, 18, 21, 'm'); // gold bits, 3 rows each
  rect(g, 13, 15, 18, 15, 'G'); rect(g, 13, 19, 17, 19, 'G'); // bits' lit tops
  line(g, 14, 17, 19, 17, 'd'); line(g, 14, 21, 18, 21, 'd'); // bits' shadowed undersides
  outline(g);
  return rows(g);
};

// Tracking Rune: a TILTED irregular pebble (primary — rounded, no straight edges, unlike the padlock), dull stone with a
// lit upper-left face; a bold 2-px rune in cold blue with pale glow tips (focal accent ~8 %). Stone + magic lanes.
const trackingRune = () => {
  const g = blank();
  ellipse(g, 12, 12, 7.5, 9, 'L');                         // pebble
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (g[y][x] === 'L') { // shear it: tilt left-leaning
    const nx = Math.round(x + (y - 12) * -0.25); if (nx !== x) { g[y][x] = '.'; }
  }
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (((x + (y - 12) * 0.25 - 12) / 7.5) ** 2 + ((y - 12) / 9) ** 2 <= 1) g[y][x] = 'L';
  recolor(g, 'L', 'Q', (x, y) => ((x - 9) / 4) ** 2 + ((y - 8) / 5) ** 2 <= 1); // lit face upper-left
  recolor(g, 'L', 'w', (x, y) => x + y * 0.6 > 24);        // shadow lower-right
  put(g, 6, 16, 'w'); put(g, 16, 6, 'Q');                   // two chips
  for (let y = 6; y <= 18; y++) { put(g, 11 + Math.round((y - 12) * -0.25), y, 'B'); put(g, 12 + Math.round((y - 12) * -0.25), y, 'B'); } // stem, 2 px, following the tilt
  line(g, 8, 8, 11, 11, 'B'); line(g, 16, 7, 13, 10, 'B'); // two arms, single clean strokes
  rect(g, 9, 18, 13, 18, 'B'); rect(g, 9, 17, 9, 17, 'B'); put(g, 13, 17, 'B'); // base bar with turned-up ends
  put(g, 12, 6, 'P'); put(g, 13, 6, 'P'); put(g, 8, 8, 'P'); put(g, 16, 7, 'P'); // glow tips
  outline(g);
  return rows(g);
};

write('ui_item_smoke_bomb_01', smokeBomb());
write('ui_item_lockpick_set_01', lockpickSet());
write('ui_item_sealed_pouch_01', sealedPouch());
write('ui_item_skeleton_key_01', skeletonKey());
write('ui_item_tracking_rune_01', trackingRune());

