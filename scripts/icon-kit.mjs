// Item icons (item-icons-01, skill .claude/skills/sprites): AUTHORED 24×24 icons on the ITEM palette (kit browns + material rows). The Oracle
// Eye started as a Retro Diffusion take (art/PROMPTS.md batch 12 row 1) that read fine at 48 px but fell apart at the
// modal's 120 px (5×): uneven outline, a lopsided lens, a clipped iris. Shown that large every pixel has to be deliberate,
// so the take is redrawn here as a clean symmetric lens with the same colours — the generator gave the design, the grid
// gives the pixels. Usage: node scripts/icon-kit.mjs → art/gen/ui_item_<id>_01.png + client/public/art/ui/ (24 px; the
// _m / _s sizes come from scripts/sprite-scale.mjs)
import fs from 'node:fs';
import { PNG } from 'pngjs';

// Letter map. Kit browns (board palette): o outline, k darkest, D/w dark browns, L/Q mid browns (Q lit), T/S/P sandstone
// shadow→light, d/m/G worn gold dark→light, R/r blood red, B cold blue, E olive. ITEM rows (scripts/kit-palette.mjs
// ITEM_ROWS, CONTENT-KIT §3d — owner 2026-10-03: items must not inherit the first board's browns): steel i j n N W
// (dark→white), iron I J u U, parchment q p a A, Y light brass, ivory v V, z ink, red x X C c (shadow→pale), green e f F,
// blue b h H y, purple M O Z, g pale glow, portal magenta l s t * (dark → glint; art/PORTAL.md).
const K = {
  o: '#2c1f10', k: '#1e150a', D: '#352615', w: '#443118', L: '#745c3a', Q: '#896a3e', m: '#8e6e2c', d: '#7a5c28', G: '#b8923c', P: '#a08c68', S: '#8c7a5c', T: '#7a5a38', R: '#a53f2a', r: '#9e4632', B: '#5b7d8a', E: '#5c6b3a',
  i: '#3b3f46', j: '#5a6069', n: '#7f8791', N: '#a6adb5', W: '#cfd4d8',
  I: '#3a3430', J: '#4b4642', u: '#6a625a', U: '#8a8178',
  q: '#a8875a', p: '#c29d68', a: '#d6b882', A: '#e3c590', Y: '#d0a048', v: '#c4b48e', V: '#ddd0ad', z: '#1c2230',
  x: '#5a1a16', X: '#a02622', C: '#c8402e', c: '#e88a6a', e: '#2f5a2e', f: '#4e8a3a', F: '#7fb24f',
  b: '#24405e', h: '#3a6a95', H: '#5b9ac8', y: '#9ccfe8', M: '#4a2d6a', O: '#7a4fa8', Z: '#b08ad8', g: '#a9dde3',
  l: '#652c8c', s: '#8c3fa3', t: '#b862b8', '*': '#e7b3e2',
};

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
// Pass 3 (skill v4 §4P–4S, owner 2026-10-03: "the items all look too brown / alike due to being tied to the first board's
// design … each item needs its own identity but still follow the 2D style"). Every icon keeps its approved silhouette and
// focal feature from pass 2 but is re-materialised from the ITEM rows — the colour comes from what the object is MADE of,
// not from the sandstone board. Row colour distribution (4R), left to right as the bag shows them:
//   oracle eye      — stone + gold               (approved, unchanged)        warm
//   lockpick set    — polished STEEL + brass pick                             cool bright
//   smoke bomb      — dark IRON + grey smoke + red ember                      neutral dark
//   sealed pouch    — deep GREEN cloth + brass cord + red wax                 green
//   skeleton key    — IVORY skull + gold shaft                                pale + gold
//   tracking rune   — rough grey stone + BLUE rune                            grey + blue
//   shield          — WOOD face + steel rim + brass boss                      warm (wood is wood)
//   mirror charm    — brass frame + pale blue GLASS                           gold + pale blue
//   portal anchor   — STEEL anchor + rope + blue glowing ring                 cool mid
//   recall stone    — polished slate disc + GREEN spiral                      grey + green
//   random teleport — PARCHMENT + wood rods + PURPLE sigil                    pale + purple
//   swap stone      — BLUE gem + gold arrow                                   blue + gold
// Light top-left everywhere; outline is the shared kit outline so the row still belongs to one 2D style.

// Lockpick Set: polished steel padlock (primary — hard planes, white specular), 2-px shackle, deep keyhole anchor; a
// brass pick enters the slot on a diagonal from the lower-left (focal accent). Steel lane: crisp planes, cool greys.
const lockpickSet = () => {
  const g = blank();
  rect(g, 8, 11, 19, 21, 'n');                             // body: steel mid
  recolor(g, 'n', 'N', (x, y) => x <= 10 || y <= 12);      // lit left + top planes
  recolor(g, 'n', 'j', (x, y) => x >= 18 || y >= 20);      // shadow right + bottom
  put(g, 9, 13, 'W'); put(g, 10, 13, 'W');                 // hard specular
  ellipse(g, 13.5, 7, 5, 4.5, 'n'); ellipse(g, 13.5, 7, 3, 2.6, '.'); // shackle arc
  rect(g, 8, 7, 19, 10, '.'); rect(g, 9, 7, 10, 10, 'n'); rect(g, 17, 7, 18, 9, 'j'); // open below; legs, right one lifted
  recolor(g, 'n', 'j', (x, y) => y <= 9 && x >= 15);       // shackle shadow side
  recolor(g, 'n', 'N', (x, y) => y <= 4 && x <= 13);       // shackle lit top-left
  ellipse(g, 13.5, 14.5, 1.9, 1.9, 'k'); rect(g, 13, 16, 14, 18, 'k'); // keyhole: deep anchor
  line(g, 1, 21, 12, 16, 'Y'); line(g, 1, 22, 12, 17, 'G'); line(g, 2, 23, 13, 18, 'd'); // brass pick: lit, mid, dark edge
  rect(g, 0, 20, 2, 23, 'G'); put(g, 0, 20, 'Y'); put(g, 1, 20, 'Y'); put(g, 2, 23, 'd'); put(g, 1, 23, 'd'); // handle end
  put(g, 13, 17, 'Y'); // tip inside the slot
  outline(g);
  return rows(g);
};

// Smoke Bomb: dark iron sphere (primary — the darkest body in the row) with one sharp specular; a big pale grey smoke
// cloud billows up-right from the fuse (secondary, ~30 % of the icon — the silhouette is ball + cloud); red ember (accent).
const smokeBomb = () => {
  const g = blank();
  ellipse(g, 10, 16, 6.5, 6.5, 'J');                       // body, low-left: worn iron
  recolor(g, 'J', 'I', (x, y) => x + y > 30);              // lower-right shadow
  ellipse(g, 8, 14, 2.6, 2.6, 'u');                        // lit plane
  put(g, 7, 13, 'U'); put(g, 8, 13, 'U'); put(g, 7, 14, 'U'); // hard specular
  line(g, 13, 11, 14, 9, 'L'); line(g, 14, 11, 15, 9, 'w'); // short rope fuse up-right
  // smoke: a cloud of round puffs rising above the ball, biggest in the middle — the top half of the silhouette
  ellipse(g, 15, 5, 4.2, 3.6, 'N'); ellipse(g, 19.5, 6.5, 3, 2.6, 'N'); ellipse(g, 10.5, 4.5, 3, 2.6, 'N'); ellipse(g, 15, 2, 2.4, 1.8, 'N');
  recolor(g, 'N', 'n', (x, y) => y >= 6);                  // cloud undersides
  put(g, 14, 3, 'W'); put(g, 15, 3, 'W'); put(g, 10, 3, 'W'); // lit puff tops
  rect(g, 14, 8, 15, 9, 'C'); put(g, 15, 8, 'c'); put(g, 14, 9, 'X'); // ember at the fuse tip, under the cloud
  outline(g);
  return rows(g);
};

// Sealed Pouch: tall soft sack in deep green cloth (primary, cloth lane: curved fold shadows, no hard specular), neck
// tied with a brass cord whose ends hang (accent 1), big red wax seal with a brass stamp (focal accent 2).
const sealedPouch = () => {
  const g = blank();
  ellipse(g, 12, 15.5, 7.5, 7, 'f');                       // body
  recolor(g, 'f', 'F', (x, y) => ((x - 9) / 4.5) ** 2 + ((y - 13) / 4) ** 2 <= 1); // lit upper-left
  recolor(g, 'f', 'e', (x, y) => x + y > 32);              // lower-right shadow
  line(g, 7, 12, 6, 19, 'e'); line(g, 17, 11, 18, 18, 'e'); // soft fold shadows
  rect(g, 9, 6, 14, 9, 'f'); recolor(g, 'f', 'F', (x, y) => y >= 6 && y <= 9 && x <= 10); // neck
  ellipse(g, 9.5, 4, 2.5, 2.2, 'F'); ellipse(g, 13.5, 3.5, 2.6, 2.4, 'f'); ellipse(g, 11.5, 5.5, 3.5, 1.6, 'F'); // bunched top
  rect(g, 8, 8, 15, 8, 'Y'); rect(g, 8, 9, 15, 9, 'G'); put(g, 16, 9, 'G'); put(g, 17, 10, 'G'); put(g, 17, 11, 'd'); put(g, 7, 9, 'G'); put(g, 6, 10, 'd'); // brass cord, both ends hanging
  ellipse(g, 12, 16, 2.8, 2.8, 'C'); recolor(g, 'C', 'X', (x, y) => x + y > 29); put(g, 11, 15, 'Y'); put(g, 12, 15, 'Y'); put(g, 11, 16, 'Y'); // wax seal, brass stamp
  outline(g);
  return rows(g);
};

// Skeleton Key: a BIG ivory skull as the bow (primary, bone lane — warm soft shading, no hard specular), two deep
// sockets (anchors), a GOLD shaft with a lit left edge and two chunky gold bits (secondary; owner: "the key part gold,
// not the skeleton part"). Vertical, narrow silhouette.
const skeletonKey = () => {
  const g = blank();
  ellipse(g, 11.5, 6.5, 6, 5.5, 'V');                      // cranium: ivory
  rect(g, 9, 10, 14, 12, 'V');                             // jaw
  recolor(g, 'V', 'v', (x, y) => x + y > 19 && y < 13);    // shadow side (warm, soft)
  recolor(g, 'V', 'v', (x, y) => y >= 11 && y <= 12);      // jaw shade
  rect(g, 8, 5, 10, 7, 'k'); rect(g, 13, 5, 15, 7, 'k');   // eye sockets, 3×3
  put(g, 11, 8, 'k'); put(g, 12, 8, 'k');                  // nose
  for (const x of [9, 11, 13]) put(g, x, 12, 'k');         // tooth gaps
  rect(g, 9, 13, 13, 22, 'm'); line(g, 10, 13, 10, 22, 'Y'); line(g, 12, 14, 12, 22, 'd'); // GOLD shaft, 5 px: lit / mid / dark
  rect(g, 13, 15, 19, 17, 'm'); rect(g, 13, 19, 18, 21, 'm'); // gold bits, 3 rows each
  rect(g, 13, 15, 18, 15, 'Y'); rect(g, 13, 19, 17, 19, 'Y'); // bits' lit tops
  line(g, 14, 17, 19, 17, 'd'); line(g, 14, 21, 18, 21, 'd'); // bits' shadowed undersides
  outline(g);
  return rows(g);
};

// Tracking Rune: a TILTED irregular pebble of rough grey stone (primary — rounded, no straight edges), lit upper-left
// face; a bold 2-px rune in blue with pale glow tips (focal accent). Stone + magic lanes, no sandstone.
const trackingRune = () => {
  const g = blank();
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (((x + (y - 12) * 0.25 - 12) / 7.5) ** 2 + ((y - 12) / 9) ** 2 <= 1) g[y][x] = 'u';
  recolor(g, 'u', 'U', (x, y) => ((x - 9) / 4) ** 2 + ((y - 8) / 5) ** 2 <= 1); // lit face upper-left
  recolor(g, 'u', 'J', (x, y) => x + y * 0.6 > 24);        // shadow lower-right
  put(g, 6, 16, 'J'); put(g, 16, 6, 'U');                  // two chips
  for (let y = 6; y <= 18; y++) { put(g, 11 + Math.round((y - 12) * -0.25), y, 'H'); put(g, 12 + Math.round((y - 12) * -0.25), y, 'H'); } // stem, 2 px, following the tilt
  line(g, 8, 8, 11, 11, 'H'); line(g, 16, 7, 13, 10, 'H'); // two arms, single clean strokes
  rect(g, 9, 18, 13, 18, 'H'); rect(g, 9, 17, 9, 17, 'H'); put(g, 13, 17, 'H'); // base bar with turned-up ends
  put(g, 12, 6, 'y'); put(g, 13, 6, 'y'); put(g, 8, 8, 'y'); put(g, 16, 7, 'y'); put(g, 11, 12, 'y'); // glow tips + core
  outline(g);
  return rows(g);
};

write('ui_item_smoke_bomb_01', smokeBomb());
write('ui_item_lockpick_set_01', lockpickSet());
write('ui_item_sealed_pouch_01', sealedPouch());
write('ui_item_skeleton_key_01', skeletonKey());
write('ui_item_tracking_rune_01', trackingRune());

// Shield: heater shape (flat top, pointed bottom) tilted a little to the right, aged wood face with one plank seam, a
// STEEL rim lit top-left, a brass boss (focal) slightly above centre. Class: pointed. Lane: wood + metal rim. Wood is
// the one warm body in the lower row — it is wood.
const shield = () => {
  const g = blank();
  const inside = (x, y) => { // heater: flat top at y=3, sides straight to y=10, then curving to a point at (12, 21)
    if (y < 3 || y > 21) return false; const t = (y - 3) / 18;
    const half = t < 0.4 ? 8.5 : 8.5 * Math.cos(((t - 0.4) / 0.6) * Math.PI / 2); return Math.abs(x - 12) <= half;
  };
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inside(x, y)) g[y][x] = 'T';
  const edge = (x, y) => !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inside(x, y) && (edge(x, y) || edge(x - 1, y) || edge(x + 1, y) || edge(x, y - 1) || edge(x, y + 1))) g[y][x] = (x < 12 || y < 5) ? 'N' : 'j'; // steel rim (1 px after the outline), lit top-left
  recolor(g, 'T', 'Q', (x, y) => x <= 11 && y <= 13);      // lit wood quarter
  recolor(g, 'T', 'w', (x, y) => x + y >= 27);             // wood shadow lower-right
  line(g, 12, 6, 12, 18, 'w');                             // one central plank seam under the boss
  ellipse(g, 12, 10.5, 3.2, 3.2, 'd'); ellipse(g, 12, 10.5, 2.2, 2.2, 'G'); recolor(g, 'G', 'm', (x, y) => x + y > 23); put(g, 11, 9, 'Y'); put(g, 10, 10, 'Y'); // brass boss: dark ring, lit face, specular
  outline(g);
  return rows(g);
};

// Mirror Charm: round mirror in a brass frame (primary), pale blue GLASS with one diagonal white reflection streak
// (focal, glass lane), a short brass handle with a loop at the bottom (dangling class). Legendary → gold.
const mirrorCharm = () => {
  const g = blank();
  ellipse(g, 12, 9, 7.5, 7.5, 'm');                        // frame
  recolor(g, 'm', 'G', (x, y) => x + y < 19);              // lit frame upper-left
  recolor(g, 'G', 'Y', (x, y) => x + y < 13);              // brass rim light
  ellipse(g, 12, 9, 5.3, 5.3, 'y');                        // glass
  recolor(g, 'y', 'H', (x, y) => x + y > 23);              // glass shadow lower-right
  recolor(g, 'H', 'h', (x, y) => x + y > 26);              // deep glass edge
  line(g, 8, 11, 13, 6, 'W'); line(g, 9, 11, 14, 6, 'W'); line(g, 10, 13, 15, 8, 'W'); // reflection streaks
  rect(g, 11, 16, 13, 20, 'm'); line(g, 11, 16, 11, 20, 'G'); // handle
  ellipse(g, 12, 21.5, 2, 1.6, 'm'); put(g, 12, 21, '.'); put(g, 11, 21, 'G'); // loop
  outline(g);
  return rows(g);
};

// Portal Anchor: ship's anchor in STEEL — shank, curved arms with flukes (hooked class), a ring at the top glowing in the
// PORTAL's own magenta (owner 2026-10-03: "the gem the colour of the portal"; art/PORTAL.md spiral tones) with a pale
// core (focal accent), a brown rope wrapping the shank (secondary, the only warm note).
const portalAnchor = () => {
  const g = blank();
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const o = ((x - 12) / 8.5) ** 2 + ((y - 13) / 7.5) ** 2, i = ((x - 12) / 5.5) ** 2 + ((y - 13) / 4.2) ** 2; if (y >= 13 && o <= 1 && i >= 1) g[y][x] = x < 12 ? 'n' : 'j'; } // arms: 3-px ring, lit left half
  rect(g, 10, 5, 13, 19, 'n'); line(g, 10, 5, 10, 19, 'N'); line(g, 13, 6, 13, 19, 'j'); // shank 4 px: lit left, dark right
  rect(g, 6, 7, 17, 9, 'n'); line(g, 6, 7, 17, 7, 'N'); line(g, 7, 9, 17, 9, 'j'); // stock 3 rows, lit top, dark bottom
  for (const [x, y] of [[4, 11], [4, 12], [5, 12], [3, 12], [20, 11], [20, 12], [19, 12], [21, 12]]) put(g, x, y, 'n'); // flukes: small barbs at the arm tips
  put(g, 4, 11, 'N'); put(g, 20, 11, 'N');
  rect(g, 11, 20, 12, 21, 'n'); put(g, 13, 21, 'j'); put(g, 10, 21, 'n'); // crown point at the bottom
  ellipse(g, 12, 3, 3.2, 2.8, 's'); recolor(g, 's', 'l', (x, y) => y >= 4 && x >= 12); recolor(g, 's', 't', (x, y) => x + y <= 13); put(g, 11, 2, '*'); put(g, 12, 2, '*'); put(g, 11, 3, '*'); // glowing ring: the portal's magenta, pale core
  put(g, 12, 5, 'n'); put(g, 11, 5, 'n'); put(g, 13, 5, 'j'); // collar where the ring meets the shank
  for (const [x, y] of [[10, 11], [11, 11], [12, 13], [13, 13], [10, 15], [11, 15]]) put(g, x, y, 'Q'); // rope wraps
  for (const [x, y] of [[12, 11], [11, 13], [12, 15]]) put(g, x, y, 'L');
  outline(g);
  return rows(g);
};

// Recall Stone: a flat polished slate disc seen at an angle (horizontal oval, thickness edge below), cool grey with a
// soft polished highlight, an etched GREEN spiral that returns to its start (focal). Class: flat disc. Lane: polished stone.
const recallStone = () => {
  const g = blank();
  ellipse(g, 12, 14.5, 9.5, 5, 'i'); ellipse(g, 12, 11.5, 9.5, 6, 'n'); // dark thickness edge + top face
  recolor(g, 'n', 'N', (x, y) => ((x - 8.5) / 5) ** 2 + ((y - 9.5) / 2.6) ** 2 <= 1); // polished highlight
  recolor(g, 'n', 'j', (x, y) => x + y > 27);              // face shadow lower-right
  const pts = []; for (let a = 0; a <= Math.PI * 1.75; a += 0.08) { const r = 5.2 - a * 0.75; pts.push([13 + r * Math.cos(a), 11.5 + r * Math.sin(a) * 0.7]); }
  for (const [fx, fy] of pts) for (const dx of [0, 1]) { const x = Math.round(fx) + dx, y = Math.round(fy); if (g[y]?.[x] && g[y][x] !== '.') g[y][x] = 'F'; }
  put(g, 18, 9, 'F'); put(g, 19, 10, 'F'); put(g, 17, 8, 'F'); put(g, 19, 11, 'F'); // arrowhead at the outer end: "back"
  recolor(g, 'F', 'f', (x, y) => x + y > 27);              // spiral shaded on the shadow side
  outline(g);
  return rows(g);
};

// Random Teleport: an unrolled PARCHMENT scroll — pale sheet (primary, flat), two dark wooden rods with rolled ends top
// and bottom (silhouette), a PURPLE teleport sigil inked on the sheet (focal: magic, not a label) with ink lines.
const randomTeleport = () => {
  const g = blank();
  rect(g, 6, 6, 17, 17, 'a');                              // sheet
  recolor(g, 'a', 'A', (x, y) => x <= 8 || y <= 7);        // lit top-left of the sheet
  recolor(g, 'a', 'p', (x, y) => x >= 15 || y >= 16);      // sheet shadow right/bottom
  for (const y of [8, 15]) line(g, 8, y, 14, y, 'q');      // two faint ink lines above / below the sigil
  // sigil: a purple ring with a dot and four tiny rays
  ellipse(g, 11.5, 11.5, 3, 3, 'O'); ellipse(g, 11.5, 11.5, 1.6, 1.6, 'a'); put(g, 11, 11, 'Z'); put(g, 12, 11, 'Z'); put(g, 11, 12, 'M'); put(g, 12, 12, 'M');
  for (const [x, y] of [[11, 7], [12, 7], [11, 16], [12, 16]]) put(g, x, y, 'O');
  rect(g, 4, 3, 19, 5, 'T'); rect(g, 4, 18, 19, 20, 'T');  // rolled ends
  recolor(g, 'T', 'Q', (x, y) => y === 3 || y === 18);     // lit top of each roll
  rect(g, 3, 3, 3, 5, 'w'); rect(g, 20, 3, 20, 5, 'w'); rect(g, 3, 18, 3, 20, 'w'); rect(g, 20, 18, 20, 20, 'w'); // rod caps
  outline(g);
  return rows(g);
};

// Swap Stone: a big faceted BLUE gem (primary; gem lane — pale upper-left facet, mid and deep facets, one white
// specular) with ONE gold double-headed arrow etched straight across its middle (focal: "swap"). Legendary → gold on blue.
const swapStone = () => {
  const g = blank();
  const gem = (x, y) => Math.abs(x - 12) + Math.abs(y - 12) * 1.1 <= 9.5 && y >= 3 && y <= 21; // diamond cut
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (gem(x, y)) g[y][x] = (x <= 11 && y <= 10) ? 'y' : (x + y >= 29) ? 'b' : (x >= 13 && y >= 13) ? 'h' : (x <= 10 && y >= 13) ? 'h' : 'H';
  recolor(g, 'y', 'H', (x, y) => x + y >= 19);             // mid facet between bright and body
  put(g, 8, 7, 'W'); put(g, 9, 6, 'W');                    // specular
  rect(g, 5, 11, 19, 12, 'G');                             // double-headed arrow shaft, 2 px
  for (const [x, y] of [[4, 11], [4, 12], [3, 11], [3, 12], [5, 9], [5, 10], [5, 13], [5, 14], [6, 10], [6, 13]]) put(g, x, y, 'G'); // left head
  for (const [x, y] of [[20, 11], [20, 12], [21, 11], [21, 12], [19, 9], [19, 10], [19, 13], [19, 14], [18, 10], [18, 13]]) put(g, x, y, 'G'); // right head
  recolor(g, 'G', 'Y', (x, y) => y === 11 && x <= 12);     // arrow lit upper-left
  recolor(g, 'G', 'm', (x, y) => y >= 12 && x >= 12);      // arrow shade lower-right
  outline(g);
  return rows(g);
};

write('ui_item_shield_01', shield());
write('ui_item_mirror_charm_01', mirrorCharm());
write('ui_item_portal_anchor_01', portalAnchor());
write('ui_item_recall_stone_01', recallStone());
write('ui_item_random_teleport_01', randomTeleport());
write('ui_item_swap_stone_01', swapStone());

// ---------------------------------------------------------------------------------------------------------------------
// Batch 3 — locators + scouting. Row plan against the approved 12 (skill §4J–4S: new silhouette classes, materials from
// the object, no accent repeated with a neighbour, no board browns except wood / cork):
//   boss locator      — pendant on a chain, vertical pointed · dark IRON + steel chain · dark · red glowing tip
//   dungeon compass   — solid circle · BRASS case + WHITE dial · bright · red / steel needle
//   ancient compass   — open tilted rings (astrolabe) · worn brass + steel alidade · mid · white star
//   clairvoyance      — sphere on a cradle · PURPLE glass · mid-bright · white glint
//   cartographer's ink— squat bottle + diagonal quill · glass + INK + white feather · dark body, bright quill · cork
//   treasure map      — horizontal torn sheet · PARCHMENT + ink route · bright · red X
//   footprints        — two staggered prints · dark SLATE + glowing GREEN · dark · green glow
// Light top-left everywhere.

// Boss Locator: a dowsing pendant — steel chain from the top, brass collar, dark iron cone tapering to a RED glowing point
// (focal: it points at the boss). Vertical, pointed class; the only inverted-teardrop silhouette in the bag.
const bossLocator = () => {
  const g = blank();
  for (let y = 1; y <= 5; y++) { rect(g, 11, y, 13, y, y % 2 ? 'n' : 'j'); put(g, 12, y, y % 2 ? 'j' : 'n'); } // chain links, 3 px wide (steel, 2 tones — 12 colours total)
  for (let y = 6; y <= 19; y++) { const half = Math.max(0, Math.round(6.4 * (1 - (y - 6) / 14) + 0.2)); rect(g, 12 - half, y, 12 + half, y, 'J'); } // cone
  recolor(g, 'J', 'u', (x, y) => x <= 10 && y <= 14);     // lit left plane
  recolor(g, 'J', 'I', (x) => x >= 14);                   // shadow right plane
  rect(g, 5, 6, 19, 8, 'm'); rect(g, 5, 6, 14, 6, 'G'); rect(g, 6, 6, 9, 7, 'Y'); // brass collar, lit left (no dark brass: 12 colours)
  rect(g, 10, 16, 14, 17, 'X'); rect(g, 11, 18, 13, 19, 'C'); rect(g, 11, 20, 13, 20, 'C'); put(g, 12, 21, 'c'); put(g, 12, 19, 'c'); put(g, 11, 20, 'c'); // red glowing point
  put(g, 9, 17, 'X'); put(g, 15, 17, 'X'); put(g, 10, 18, 'X'); put(g, 14, 18, 'X'); // glow bleeding onto the iron
  outline(g);
  return rows(g);
};

// Dungeon Compass: a brass pocket compass — round case lit upper-left with a crown at the top, WHITE dial with four
// ticks, a diagonal needle red to the north-east and steel to the south-west (focal), brass pin. Solid circle class.
const dungeonCompass = () => {
  const g = blank();
  rect(g, 11, 1, 13, 3, 'm'); put(g, 11, 1, 'G'); put(g, 12, 1, 'G'); // crown
  ellipse(g, 12, 12.5, 9.5, 9.5, 'm');                     // case
  recolor(g, 'm', 'G', (x, y) => x + y < 22);              // lit upper-left half
  recolor(g, 'G', 'Y', (x, y) => x + y < 15);              // rim light
  recolor(g, 'm', 'd', (x, y) => x + y > 30);              // deep lower-right
  ellipse(g, 12, 12.5, 7, 7, 'W');                         // dial
  recolor(g, 'W', 'N', (x, y) => x + y > 26);              // dial shadow lower-right
  for (const [x, y] of [[12, 6], [12, 19], [5, 12], [6, 12], [18, 12], [19, 12], [12, 7], [12, 18]]) put(g, x, y, 'j'); // N S W E ticks
  line(g, 12, 12, 17, 7, 'C'); line(g, 13, 12, 17, 8, 'X'); line(g, 12, 13, 8, 17, 'j'); line(g, 11, 13, 8, 16, 'i'); // needle: red NE, steel SW
  put(g, 17, 7, 'c'); put(g, 12, 12, 'Y'); put(g, 12, 13, 'G'); // red tip light, brass pin
  outline(g);
  return rows(g);
};

// Ancient Compass: a worn brass astrolabe — a thick outer ring with a hanging loop, a tilted inner plate seen edge-on, a
// diagonal steel alidade, a WHITE star at the pivot (focal). Open-ring class: you see through it, unlike the compass.
const ancientCompass = () => {
  const g = blank();
  rect(g, 11, 1, 13, 2, 'G'); put(g, 12, 1, 'Y'); put(g, 12, 2, 'm'); // hanging loop
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const o = ((x - 12) / 10) ** 2 + ((y - 12.5) / 9.6) ** 2, i = ((x - 12) / 6.4) ** 2 + ((y - 12.5) / 6) ** 2; if (o <= 1 && i >= 1) g[y][x] = x + y < 22 ? 'G' : 'm'; } // outer ring, 3–4 px, lit upper-left
  recolor(g, 'G', 'Y', (x, y) => x + y < 14);              // rim light
  recolor(g, 'm', 'd', (x, y) => x + y > 32);              // ring shadow lower-right
  for (const [x, y] of [[20, 17], [21, 16], [20, 18]]) put(g, x, y, '.'); // a chip out of the worn ring
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const o = ((x - 12) / 6.6) ** 2 + ((y - 12.5) / 3.4) ** 2; if (o <= 1 && g[y][x] === '.') g[y][x] = y < 12.5 ? 'd' : 'm'; } // tilted inner plate
  rect(g, 8, 12, 16, 13, 'i'); rect(g, 9, 12, 15, 12, 'j'); // the plate's engraved slot, dark steel
  line(g, 6, 18, 18, 6, 'n'); line(g, 7, 18, 18, 7, 'j');  // steel alidade across the opening
  rect(g, 11, 12, 13, 13, 'W'); put(g, 12, 11, 'W'); put(g, 12, 14, 'W'); put(g, 10, 12, 'N'); put(g, 14, 13, 'N'); // star
  outline(g);
  return rows(g);
};

// Clairvoyance: a crystal ball — PURPLE glass sphere with a lighter swirl and one white glint (focal), sitting in a dark
// iron cradle with three claws. Sphere-on-base class; the only purple body in the bag.
const clairvoyance = () => {
  const g = blank();
  ellipse(g, 12, 10, 7.6, 7.6, 'O');                       // orb
  recolor(g, 'O', 'M', (x, y) => x + y > 26);              // shadow lower-right
  recolor(g, 'O', 'Z', (x, y) => ((x - 9.5) / 4) ** 2 + ((y - 7.5) / 3.6) ** 2 <= 1); // lit upper-left
  for (const [x, y] of [[8, 13], [9, 14], [10, 14], [11, 14], [12, 13], [13, 12], [13, 11], [12, 10]]) put(g, x, y, 'Z'); // inner swirl
  put(g, 8, 6, 'W'); put(g, 9, 5, 'W'); put(g, 9, 6, 'g'); // glint
  rect(g, 7, 20, 17, 21, 'J'); rect(g, 7, 20, 12, 20, 'u'); rect(g, 13, 21, 17, 21, 'I'); // base
  for (const [x0, y0] of [[6, 16], [17, 16]]) { rect(g, x0, y0, x0 + 1, 19, 'J'); put(g, x0, y0, 'u'); } // side claws
  rect(g, 11, 17, 13, 19, 'J'); put(g, 11, 17, 'u');       // front claw
  outline(g);
  return rows(g);
};

// Cartographer's Ink: a squat glass bottle of dark INK with a cork, a WHITE quill standing in it rising up-right (focal,
// the brightest shape), its nib in the ink. Glass + ink + feather lanes; the only white body in the bag.
const cartographersInk = () => {
  const g = blank();
  rect(g, 3, 12, 13, 21, 'z'); for (const [x, y] of [[3, 12], [13, 12], [3, 21], [13, 21]]) put(g, x, y, '.'); // bottle body (rounded)
  recolor(g, 'z', 'b', (x, y) => x <= 6 && y <= 18);       // ink sheen left
  rect(g, 4, 13, 4, 17, 'h'); put(g, 5, 13, 'h');          // glass highlight
  rect(g, 6, 9, 10, 11, 'n'); rect(g, 6, 9, 6, 11, 'N');   // glass neck
  rect(g, 5, 6, 11, 8, 'T'); rect(g, 5, 6, 8, 6, 'Q');     // cork
  rect(g, 11, 15, 12, 20, 'j');                            // ink level shade (right wall)
  // quill: a 3–4 px white feather from the neck up to the top-right corner, dark vane line, barbs widening upward
  for (let t = 0; t <= 10; t++) { const x = 11 + t, y = 12 - t; rect(g, x, y - 1, x + 1, y, 'W'); put(g, x + 2, y - 1, 'N'); put(g, x, y + 1, 'N'); if (t >= 3) { put(g, x - 1, y - 1, 'W'); put(g, x + 1, y - 2, 'W'); } }
  for (let t = 1; t <= 9; t++) put(g, 12 + t, 12 - t, 'j'); // vane line
  put(g, 22, 1, 'W'); put(g, 21, 1, 'N');
  line(g, 9, 14, 11, 12, 'G'); put(g, 9, 14, 'Y');         // brass nib into the ink
  outline(g);
  return rows(g);
};

// Treasure Map: an unrolled PARCHMENT sheet with a torn right edge and a curled corner (silhouette), an ink-blue sea along
// the left, a dotted route across the land to a RED X (focal). Horizontal sheet class: no rods, unlike the teleport scroll.
const treasureMap = () => {
  const g = blank();
  rect(g, 2, 5, 21, 19, 'a');                              // sheet
  recolor(g, 'a', 'A', (x, y) => y <= 7 && x >= 9);        // lit top
  recolor(g, 'a', 'p', (x, y) => x >= 18 || y >= 17);      // shadow right / bottom
  for (const [x, y] of [[21, 6], [21, 9], [21, 10], [21, 14], [20, 14], [21, 17], [21, 18], [21, 19], [20, 19]]) put(g, x, y, '.'); // torn edge + curled corner
  put(g, 19, 18, 'q'); put(g, 20, 18, 'q'); put(g, 19, 19, 'q'); // the curl's shadow
  const shore = (y) => [6, 6, 7, 7, 8, 9, 9, 8, 7, 7, 6, 6, 7, 7, 7][y - 5] ?? 6; // coastline x per row
  for (let y = 5; y <= 19; y++) for (let x = 2; x < shore(y); x++) if (g[y][x] !== '.') g[y][x] = 'b'; // the sea, ink-blue wash
  for (let y = 5; y <= 19; y++) put(g, shore(y) - 1, y, 'h'); // shoreline
  for (const [x, y] of [[9, 16], [11, 15], [12, 13], [13, 11], [14, 10], [15, 9]]) put(g, x, y, 'z'); // dotted route
  line(g, 15, 7, 19, 11, 'C'); line(g, 19, 7, 15, 11, 'C'); put(g, 17, 9, 'X'); // red X
  for (const [x, y] of [[10, 10], [11, 9], [10, 9]]) put(g, x, y, 'q'); // a hill mark
  outline(g);
  return rows(g);
};

// Footprints: two staggered boot prints glowing GREEN on a dark slate flagstone (focal: the prints — sole and heel each).
// Staggered-prints class; green glow on dark stone reads as tracking magic, the only such body in the bag.
const footprints = () => {
  const g = blank();
  rect(g, 2, 3, 21, 21, 'j'); for (const [x, y] of [[2, 3], [21, 3], [2, 21], [21, 21], [3, 3], [2, 4], [20, 21], [21, 20]]) put(g, x, y, '.'); // flagstone, clipped corners
  recolor(g, 'j', 'n', (x, y) => y <= 4 || x <= 3);        // lit top / left edge
  recolor(g, 'j', 'i', (x, y) => x + y > 34);              // shadow lower-right
  for (const [x, y] of [[21, 10], [2, 14], [12, 3], [8, 21]]) put(g, x, y, '.'); // chipped edges
  const print = (cx, cy) => {                              // a boot: sole wider at the toe, narrow waist, separate heel
    for (let y = -4; y <= 1; y++) { const half = y <= -2 ? 2 : y <= 0 ? 1.5 : 1; for (let x = Math.round(cx - half); x <= Math.round(cx + half); x++) put(g, x, cy + y, 'F'); }
    rect(g, cx - 1, cy + 3, cx + 1, cy + 4, 'F');
    put(g, cx + 2, cy - 1, 'f'); put(g, cx + 1, cy + 1, 'f'); put(g, cx + 1, cy + 4, 'f'); put(g, cx - 2, cy - 3, 'f'); // shaded right / lower edges
    put(g, cx - 1, cy - 3, 'g');                           // glow core at the toe
  };
  print(8, 13); print(15, 7);                              // left foot back, right foot forward
  outline(g);
  return rows(g);
};

write('ui_item_boss_locator_01', bossLocator());
write('ui_item_dungeon_compass_01', dungeonCompass());
write('ui_item_ancient_compass_01', ancientCompass());
write('ui_item_clairvoyance_01', clairvoyance());
write('ui_item_cartographers_ink_01', cartographersInk());
write('ui_item_treasure_map_01', treasureMap());
write('ui_item_footprints_01', footprints());

// ---------------------------------------------------------------------------------------------------------------------
// Batch 4 — sabotage + reward items. Row plan against the approved 19 (skill §4J–4S):
//   thief's hand    — a gloved hand pinching a coin · dark leather glove (iron greys) · dark · gold coin
//   curse of burden — squat iron weight with a ring · dark IRON · dark · purple curse glyph
//   cloak           — triangular hooded drape · INDIGO cloth · dark-mid · silver clasp
//   lucky coin      — tilted gold disc · GOLD (the only gold body) · bright · green clover
//   greedy hands    — two cupped hands, bowl shape · pale skin (parchment tones) · bright · red / blue / green gems
//   scavenger bag   — open squat sack · BURLAP (dark parchment) + rope · mid · ivory bone poking out
// Light top-left everywhere.

// Thief's Hand: a dark leather glove reaching UP — a palm block, four 3-px fingers separated by real gaps (the outline
// draws each one), a thumb on the right — a GOLD coin held at the fingertips (focal). Hand class — the only fingers.
const thiefsHand = () => {
  const g = blank();
  rect(g, 4, 13, 18, 18, 'J');                             // palm
  rect(g, 6, 19, 16, 21, 'I'); rect(g, 6, 19, 16, 19, 'u'); // cuff
  recolor(g, 'J', 'u', (x, y) => x <= 7 && y <= 15);       // lit upper-left of the palm
  recolor(g, 'J', 'I', (x) => x >= 16);                 // shadow right
  for (const [x0, top] of [[4, 8], [8, 6], [12, 7], [16, 9]]) { rect(g, x0, top, x0 + 2, 13, 'J'); rect(g, x0, top, x0, 13, 'u'); put(g, x0 + 2, top + 1, 'I'); } // fingers
  for (const x of [7, 11, 15]) rect(g, x, 5, x, 12, '.');  // gaps between the fingers
  rect(g, 19, 11, 21, 16, 'J'); rect(g, 19, 11, 19, 16, 'u'); put(g, 21, 11, 'I'); put(g, 21, 17, 'I'); put(g, 20, 17, 'J'); // thumb, right side
  ellipse(g, 15.5, 4, 3.4, 3.2, 'G'); recolor(g, 'G', 'Y', (x, y) => x + y < 17); recolor(g, 'G', 'm', (x, y) => x + y > 21); // the coin at the fingertips
  put(g, 15, 3, 'd'); put(g, 16, 3, 'd'); put(g, 15, 4, 'd'); // a mark on the coin
  rect(g, 12, 7, 14, 7, 'J'); rect(g, 16, 9, 18, 9, 'J'); put(g, 19, 11, 'J'); // fingertips in front of the coin's lower edge
  outline(g);
  return rows(g);
};

// Curse of Burden: a heavy dark iron weight — flat-topped trapezoid with a carrying ring, a bright edge top-left — stamped
// with a PURPLE glowing curse glyph (focal). Squat class; dark iron body like the bomb but a different shape and accent.
const curseOfBurden = () => {
  const g = blank();
  for (let y = 7; y <= 21; y++) { const half = Math.round(5 + (y - 7) * 0.45); rect(g, 12 - half, y, 12 + half, y, 'J'); } // trapezoid body
  recolor(g, 'J', 'u', (x, y) => x <= 9 && y <= 15);       // lit upper-left plane (large: the small sizes must stay above mean lum 60)
  recolor(g, 'J', 'I', (x, y) => x >= 16 || y >= 20);      // shadow right / bottom
  rect(g, 7, 7, 17, 7, 'U'); put(g, 7, 8, 'U'); put(g, 8, 8, 'U'); // bright top edge
  ellipse(g, 12, 4, 3.4, 2.8, 'n'); ellipse(g, 12, 4, 1.6, 1.2, '.'); recolor(g, 'n', 'j', (x, y) => y >= 4 && x >= 12 && g[y][x] === 'n'); // carrying ring
  // glyph: a purple circle with a vertical bar and two short arms — "burden"
  for (const [x, y] of [[10, 11], [11, 10], [12, 10], [13, 10], [14, 11], [9, 12], [15, 12], [9, 13], [15, 13], [9, 14], [15, 14], [10, 15], [11, 16], [12, 16], [13, 16], [14, 15]]) put(g, x, y, 'O');
  rect(g, 12, 12, 12, 15, 'Z'); put(g, 11, 13, 'Z'); put(g, 13, 13, 'Z'); put(g, 12, 11, 'Z'); // bright core bar
  put(g, 10, 12, 'M'); put(g, 14, 14, 'M');                 // glyph shade
  outline(g);
  return rows(g);
};

// Cloak: a hooded cloak draped on nothing — the hood a dark peak at the top, the body widening to a ragged hem, a SILVER
// clasp at the throat (focal), the left half lit, the right half in deep shadow. Triangular-drape class; indigo cloth.
const cloak = () => {
  const g = blank();
  for (let y = 2; y <= 21; y++) { const half = Math.round(1.5 + (y - 2) * 0.45); rect(g, 12 - half, y, 12 + half, y, 'h'); } // drape, lit tone
  for (const [x, y] of [[4, 21], [7, 21], [10, 21], [14, 21], [17, 21], [20, 21]]) put(g, x, y, '.'); // ragged hem
  ellipse(g, 12, 6, 3.2, 3.6, 'h');                        // hood
  recolor(g, 'h', 'b', (x, y) => x >= 13 && y >= 4);       // right side in shadow (the lit side is the bigger one: mean lum)
  recolor(g, 'b', 'z', (x, y) => x >= 17 && y >= 12);      // deep shadow far right
  ellipse(g, 12.5, 7, 1.8, 2.2, 'z');                      // the hood's dark hollow
  line(g, 9, 11, 8, 20, 'b'); line(g, 6, 14, 5, 20, 'b');  // fold lines on the lit side
  line(g, 13, 10, 13, 20, 'z');                            // the opening's edge
  put(g, 7, 12, 'H'); put(g, 7, 13, 'H'); put(g, 6, 16, 'H'); // sheen on the lit folds
  rect(g, 11, 9, 13, 10, 'N'); put(g, 11, 9, 'W'); put(g, 12, 11, 'n'); // silver clasp
  outline(g);
  return rows(g);
};

// Lucky Coin: a GOLD coin tilted toward the viewer — a wide oval face inside a raised rim, a thick dark edge below, a
// four-leaf clover in green embossed on the face (focal), one bright rim light. Tilted-disc class; the only gold body.
const luckyCoin = () => {
  const g = blank();
  ellipse(g, 12, 15, 9.5, 5.4, 'd');                       // the edge (thickness) below
  ellipse(g, 12, 15.5, 8.5, 4.2, 'w');                     // the edge's underside shadow
  ellipse(g, 12, 11.5, 9.5, 6.4, 'm');                     // rim
  recolor(g, 'm', 'Y', (x, y) => x + y < 16);              // rim light upper-left
  recolor(g, 'm', 'd', (x, y) => x + y > 30);              // rim shade lower-right
  ellipse(g, 12, 11.5, 7.6, 4.8, 'G');                     // face field, recessed
  recolor(g, 'G', 'Y', (x, y) => ((x - 9) / 4) ** 2 + ((y - 9.5) / 2) ** 2 <= 1); // face highlight
  recolor(g, 'G', 'm', (x, y) => x + y > 27);              // face shade
  for (const [cx, cy] of [[10, 9.5], [14, 9.5], [10, 13], [14, 13]]) ellipse(g, cx, cy, 2, 1.8, 'f'); // clover leaves, bigger
  for (const [x, y] of [[9, 9], [13, 9], [9, 12], [10, 12], [13, 12]]) put(g, x, y, 'F'); // leaf highlights
  rect(g, 12, 9, 12, 13, 'e'); rect(g, 10, 11, 14, 11, 'e'); put(g, 13, 14, 'e'); put(g, 14, 15, 'e'); // the leaves' seams + stem
  outline(g);
  return rows(g);
};

// Greedy Hands: two cupped PALE hands side by side forming a bowl, three gems — red, blue, green — heaped in them (focal).
// Bowl class; pale skin in parchment tones against dark cuffs, bright body, three small accents.
const greedyHands = () => {
  const g = blank();
  // palms: two overlapping ovals, the bowl
  ellipse(g, 8.5, 15, 5.5, 4.2, 'p'); ellipse(g, 15.5, 15, 5.5, 4.2, 'p');
  recolor(g, 'p', 'a', (x, y) => y <= 14 && x <= 12);      // lit left hand
  recolor(g, 'p', 'q', (x, y) => y >= 17 || x >= 18);      // shadow lower / right
  // fingers rising from the outer edges, two per hand
  for (const [x0, y0] of [[3, 9], [5, 8]]) { rect(g, x0, y0, x0 + 1, 13, 'a'); put(g, x0, y0, 'A'); }
  for (const [x0, y0] of [[18, 8], [20, 9]]) { rect(g, x0, y0, x0 + 1, 13, 'p'); put(g, x0, y0, 'a'); }
  line(g, 12, 13, 12, 18, 'q');                            // the seam between the hands
  rect(g, 6, 19, 11, 21, 'J'); rect(g, 13, 19, 18, 21, 'J'); rect(g, 6, 19, 11, 19, 'u'); // cuffs
  // gems heaped: red left, blue centre top, green right
  ellipse(g, 9, 10.5, 2, 2, 'C'); put(g, 10, 11, 'X'); put(g, 10, 12, 'X');   // one shade tone per gem: 9 colours total
  ellipse(g, 12.5, 8.5, 2.2, 2.2, 'H'); put(g, 12, 7, 'y'); put(g, 11, 7, 'y');
  ellipse(g, 16, 10.5, 2, 2, 'f'); put(g, 15, 10, 'F'); put(g, 15, 9, 'F');
  outline(g);
  return rows(g);
};

// Scavenger Bag: an open BURLAP sack — squat, wide at the bottom, the mouth gathered open with a rope tie, dark inside —
// a big IVORY bone poking out of the top (focal: scavenged loot). Open-sack class: wider than tall, unlike the sealed pouch.
const scavengerBag = () => {
  const g = blank();
  ellipse(g, 12, 16, 9, 6.5, 'q');                         // body
  rect(g, 6, 9, 18, 13, 'q');                              // upper body to the mouth
  recolor(g, 'q', 'p', (x, y) => ((x - 8.5) / 5) ** 2 + ((y - 14) / 5) ** 2 <= 1); // lit upper-left
  recolor(g, 'q', 'T', (x, y) => x + y > 31);              // shadow lower-right (burlap shade)
  line(g, 10, 14, 9, 21, 'T'); line(g, 15, 13, 16, 20, 'T'); // sack folds
  ellipse(g, 12, 8, 6.5, 2.6, 'w'); ellipse(g, 12, 8.5, 5, 1.6, 'k'); // the open mouth: dark inside
  for (const x of [6, 9, 12, 15, 18]) put(g, x, 6, 'q');   // gathered rim pleats
  rect(g, 5, 10, 19, 10, 'L'); rect(g, 5, 11, 19, 11, 'Q'); put(g, 4, 11, 'L'); put(g, 3, 12, 'L'); put(g, 3, 13, 'Q'); put(g, 4, 14, 'L'); // rope tie + hanging end
  // bone poking out: a 3-px shaft leaning up-right with a double knob at the top
  line(g, 10, 8, 16, 2, 'V'); line(g, 11, 8, 17, 2, 'V'); line(g, 12, 8, 18, 2, 'v');
  rect(g, 16, 0, 19, 1, 'V'); put(g, 19, 2, 'V'); put(g, 20, 1, 'v'); put(g, 18, 3, 'v'); put(g, 15, 0, 'V'); put(g, 16, 2, 'v'); // knobs
  // a stitched patch
  rect(g, 13, 15, 16, 18, 'p'); put(g, 13, 15, 'T'); put(g, 16, 18, 'T'); put(g, 16, 15, 'T'); put(g, 13, 18, 'T');
  outline(g);
  return rows(g);
};

write('ui_item_thiefs_hand_01', thiefsHand());
write('ui_item_curse_of_burden_01', curseOfBurden());
write('ui_item_cloak_01', cloak());
write('ui_item_lucky_coin_01', luckyCoin());
write('ui_item_greedy_hands_01', greedyHands());
write('ui_item_scavenger_bag_01', scavengerBag());

// ---------------------------------------------------------------------------------------------------------------------
// Batch 5 — the last: the key family + contracts and mimics. Row plan against the approved 25 (skill §4J–4S):
//   iron / steel keys — the bronze key's exact shape, recoloured per metal (family: one shape, metal tones per key)
//   blood contract    — vertical torn parchment · PARCHMENT + ink lines · bright · red blood signature + drip
//   mimic detector    — diagonal magnifying lens · brass rim + GREEN glass + wood handle · mid · white tooth in the lens
//   mimic lure        — fishing lure on a line · steel hook + red / white feathers · mid · gold bead
//   bait chest        — small chest, lid ajar · dark wood + iron bands · dark · ivory teeth + red eye
// Light top-left everywhere.

// Blood Contract: a vertical parchment sheet, torn along the bottom, three ink lines of text, a RED blood signature
// smeared across the lower third with a drip running off the torn edge (focal). Vertical-sheet class: portrait, no rods.
const bloodContract = () => {
  const g = blank();
  rect(g, 6, 2, 17, 21, 'a');                              // sheet
  recolor(g, 'a', 'A', (x, y) => x <= 8 || y <= 4);        // lit top-left
  recolor(g, 'a', 'p', (x, y) => x >= 16 || y >= 19);      // shadow right / bottom
  for (const [x, y] of [[6, 21], [8, 21], [9, 21], [12, 21], [14, 21], [15, 21], [17, 21], [17, 20], [6, 20]]) put(g, x, y, '.'); // torn bottom
  put(g, 17, 2, '.'); put(g, 16, 2, 'q');                  // a dog-eared corner
  for (const y of [6, 9, 12]) line(g, 8, y, 15, y, 'z');   // ink lines of text
  put(g, 8, 7, 'z'); put(g, 13, 10, 'z');                  // uneven line ends
  // the blood signature: a bold diagonal stroke with a loop, then a drip down the sheet
  line(g, 8, 17, 12, 14, 'C'); line(g, 8, 18, 12, 15, 'X'); line(g, 12, 14, 15, 16, 'C'); put(g, 14, 15, 'C'); put(g, 13, 17, 'X');
  rect(g, 14, 17, 14, 20, 'X'); put(g, 14, 21, 'C'); put(g, 14, 22, 'x'); // drip off the torn edge
  put(g, 9, 16, 'X');                                      // a splatter dot
  outline(g);
  return rows(g);
};

// Mimic Detector: a magnifying lens held diagonally — brass rim lit upper-left, GREEN glass with a white glint, a sharp
// white tooth seen through the glass (focal: it finds mimics), a dark wood handle to the lower-left. Diagonal lens class.
const mimicDetector = () => {
  const g = blank();
  line(g, 2, 21, 7, 16, 'T'); line(g, 3, 22, 8, 17, 'w'); line(g, 2, 20, 6, 16, 'L'); // wood handle, 3 px
  ellipse(g, 14, 10, 7.5, 7.5, 'm');                       // brass rim
  recolor(g, 'm', 'G', (x, y) => x + y < 22);              // lit rim upper-left
  recolor(g, 'G', 'Y', (x, y) => x + y < 16);              // rim light
  ellipse(g, 14, 10, 5.4, 5.4, 'f');                       // green glass
  recolor(g, 'f', 'F', (x, y) => x + y < 21);              // glass lit upper-left
  recolor(g, 'f', 'e', (x, y) => x + y > 27);              // glass deep lower-right
  line(g, 10, 9, 13, 6, 'W'); line(g, 10, 10, 12, 8, 'W'); // glint streak
  for (const [x, y] of [[14, 9], [15, 9], [16, 9], [14, 10], [16, 10], [14, 11], [16, 11], [15, 12], [15, 13]]) put(g, x, y, 'V'); // a fang seen in the lens
  put(g, 15, 10, 'v'); put(g, 15, 11, 'v');                // fang shade
  rect(g, 8, 15, 9, 16, 'd'); put(g, 9, 15, 'm');          // rim-to-handle collar
  outline(g);
  return rows(g);
};

// Mimic Lure: a fishing lure hanging from a line — gold bead at the top, a body of RED and WHITE feathers, a steel hook
// curving out below (focal silhouette). Hook-and-feathers class; the only lure-like shape in the bag.
const mimicLure = () => {
  const g = blank();
  for (let y = 0; y <= 4; y++) put(g, 12, y, 'N');          // the line
  ellipse(g, 12, 6, 2.2, 2, 'G'); put(g, 11, 5, 'Y'); put(g, 13, 7, 'm'); // gold bead
  // feather body: red on the left, white on the right, widening then tapering, with barb lines
  for (let y = 8; y <= 15; y++) { const half = y <= 11 ? 3 : 4 - (y - 11) * 0.5; rect(g, Math.round(12 - half), y, 12, y, 'C'); rect(g, 13, y, Math.round(12 + half), y, 'W'); }
  recolor(g, 'C', 'X', (x, y) => y >= 13);                 // red shade lower
  recolor(g, 'W', 'N', (x, y) => x >= 15 && y >= 10);      // white shade right
  for (const y of [9, 11, 13]) { put(g, 10, y, 'X'); put(g, 14, y, 'N'); } // barb lines
  rect(g, 11, 16, 13, 17, 'n');                            // body tail into the hook
  // steel hook: down the middle then curving right and back up to a barb
  rect(g, 12, 18, 13, 20, 'n'); rect(g, 14, 20, 16, 21, 'n'); rect(g, 17, 18, 18, 20, 'n'); put(g, 18, 17, 'N'); put(g, 17, 16, 'N'); // bend + point
  put(g, 12, 18, 'N'); put(g, 14, 20, 'j'); put(g, 15, 21, 'j'); // hook light / shade
  outline(g);
  return rows(g);
};

// Bait Chest: a small dark wooden chest with iron bands, its lid open a crack — a row of IVORY teeth in the gap and one RED
// eye glinting inside (focal: a mimic). Box class, the only chest in the bag; dark wood + iron, not the kit's bronze bands.
const baitChest = () => {
  const g = blank();
  rect(g, 3, 11, 20, 20, 'T');                             // box
  recolor(g, 'T', 'L', (x, y) => x <= 6 && y <= 13);       // lit upper-left of the box
  recolor(g, 'T', 'w', (x, y) => y >= 18);                 // box shadow at the bottom
  for (const x of [5, 17]) rect(g, x, 11, x + 1, 20, 'J'); // iron bands on the box
  put(g, 5, 11, 'u'); put(g, 17, 11, 'u');
  // lid: a lid raised a few px, tilted back — its front edge above the box, the dark gap between
  ellipse(g, 11.5, 7, 9.5, 4.2, 'T'); rect(g, 2, 7, 21, 8, 'T');
  recolor(g, 'T', 'L', (x, y) => y <= 7 && x <= 12 && y >= 3); // lid lit top-left
  for (const x of [5, 17]) rect(g, x, 4, x + 1, 8, 'J');    // bands on the lid
  rect(g, 3, 9, 20, 10, 'k');                              // the dark gap
  for (const x of [4, 7, 10, 13, 16, 19]) put(g, x, 9, 'V'); // upper teeth hanging from the lid
  for (const x of [5, 8, 11, 14, 17]) put(g, x, 10, 'V');  // lower teeth
  put(g, 12, 9, 'C'); put(g, 12, 10, 'C'); put(g, 11, 9, 'C'); // the eye, red
  put(g, 11, 15, 'J'); put(g, 12, 15, 'u'); put(g, 11, 16, 'J'); put(g, 12, 16, 'J'); // iron lock plate
  outline(g);
  return rows(g);
};

write('ui_item_blood_contract_01', bloodContract());
write('ui_item_mimic_detector_01', mimicDetector());
write('ui_item_mimic_lure_01', mimicLure());
write('ui_item_bait_chest_01', baitChest());

// Key family (ticket: "one shape, metal tones per key"): the bronze key's three hand-authored sizes (scripts/hotbar-kit.mjs,
// worn gold G / m / d) recoloured per metal — iron in the worn-iron row, steel in the polished-steel row. Same pixels,
// so the three keys read as one family and differ only by metal, like the doors they open.
const METALS = {
  iron: { '#b8923c': '#8a8178', '#8e6e2c': '#6a625a', '#7a5c28': '#4b4642' },
  steel: { '#b8923c': '#cfd4d8', '#8e6e2c': '#a6adb5', '#7a5c28': '#7f8791' },
};
// at 16 px the outline is a third of the key, so the iron key's darkest tone lifts to the mid one there (mean lum ≥ 60)
const IRON_S = { '#b8923c': '#8a8178', '#8e6e2c': '#6a625a', '#7a5c28': '#6a625a' };
for (const [metal, map0] of Object.entries(METALS)) for (const size of ['', '_m', '_s']) {
  const map = metal === 'iron' && size === '_s' ? IRON_S : map0;
  const png = PNG.sync.read(fs.readFileSync(`art/gen/ui_item_key_bronze_01${size}.png`));
  for (let i = 0; i < png.data.length; i += 4) {
    if (!png.data[i + 3]) continue;
    const hex = `#${[0, 1, 2].map((k) => png.data[i + k].toString(16).padStart(2, '0')).join('')}`;
    const to = map[hex]; if (!to) continue;
    [1, 3, 5].forEach((p, k) => { png.data[i + k] = parseInt(to.slice(p, p + 2), 16); });
  }
  const buf = PNG.sync.write(png);
  for (const f of [`art/gen/ui_item_key_${metal}_01${size}.png`, `client/public/art/ui/ui_item_key_${metal}_01${size}.png`]) fs.writeFileSync(f, buf);
  console.log('wrote', `ui_item_key_${metal}_01${size}`);
}
