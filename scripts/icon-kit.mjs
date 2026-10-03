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
/** A literal 24-row grid (the cloak's method, skill §4T): every row must be exactly 24 letters — fail loudly otherwise. */
const grid = (lines) => { if (lines.length !== 24) throw new Error(`grid: ${lines.length} rows`); lines.forEach((r, y) => { if (r.length !== 24) throw new Error(`grid row ${y} has ${r.length} chars: ${r}`); }); return lines; };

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
    if (r <= R) { // pass 4 (owner: "more personality — stronger iris colour, strange glow"): a PURPLE iris, lit upper-left
      if (cast) g[y][x] = 'M';
      else if (r > R - 1.0 && dx + dy > 0) g[y][x] = 'M'; // rim on the shadow side only
      else if (dx + dy > 3) g[y][x] = 'M';               // lower-right shade
      else if (dx + dy < -3) g[y][x] = 'Z';              // lit upper-left
      else g[y][x] = 'O';
      continue;
    }
    g[y][x] = cast ? 'T' : 'S'; // one sclera tone; the gold iris is the bright part
  }
  for (let y = 7; y <= 16; y++) for (const x of [12, 13]) if (g[y][x] !== '.' && g[y][x] !== 'o' && 'OZM'.includes(g[y][x])) g[y][x] = x === 12 ? '*' : 'k'; // slit pupil: a pale glowing slit with a dark edge
  for (const [x, y] of [[9, 9], [10, 9], [9, 10]]) g[y][x] = 'W'; // glint, upper-left of the iris
  for (const [x, y] of [[7, 13], [17, 10]]) if (g[y][x] !== '.' && g[y][x] !== 'o') g[y][x] = 'Z'; // a strange glow leaking onto the sclera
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

// ---------------------------------------------------------------------------------------------------------------------
// item-icons-02 (owner brief 2026-10-03, skill §4T): every item to the Cloak of Invisibility's cadence — a physical
// object with layered parts, interior depth, a material, one focal feature and its own colour. Batch 1: the owner's
// bag + the brief's own examples (key, coin, bomb, map, tools). Literal grids, light top-left, kit outline.

// Bronze key (moved here from scripts/hotbar-kit.mjs — the 20 / 16 px sizes now come from sprite-scale like every other
// icon; iron / steel are recoloured from this file below). A real key: a thick ring bow with a bevelled inner edge (the
// outer face lit top-left in brass Y/G, the inner wall turning dark), a raised collar where the shaft begins, a three-plane
// shaft (lit top, mid, shadowed bottom), two stepped teeth — the longer one notched. Focal: the teeth. Pale specular on
// the bow's crown.
const keyBronze = () => grid([
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
  '....ooooo...............',
  '..ooAYGGGoo.............',
  '.oYYGGGmmmmo............',
  '.oYGGmmmmmmddo..........',
  'oYGGooooommddo..........',
  'oYGGo...omdddooooooooooo',
  'oYGGo...omddGGGGGGGGGGGo',
  'oYGGo...omddmmmmmmmmmmmo',
  'oGmdoooooddddddddddddddo',
  'ommddddddddddoodddoodddo',
  '.omdddddddddooomddoomddo',
  '..oddddddddodoomddo.omdo',
  '...oooooooo.o.ooooo.omdo',
  '....................oooo',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
]);
write('ui_item_key_bronze_01', keyBronze());

// Lockpick Set (item-icons-02: the TOOLS, not a padlock): a dark leather tool roll — soft leather with a lit top edge,
// a worn dark bottom and a deep anchor shadow, its rolled end showing as rings on the right — closed by a strap with a
// brass buckle. Three polished steel picks stand in its pockets: a hook pick, a rake with serrations, a tension wrench
// with its L-bend. Focal: the three steel tips against the dark UI. Leather brown because leather is brown.
const lockpickSet = () => grid([
  '........................',
  '........................',
  '....oooo................',
  '...oNNNjo...............',
  '...oNjoo..oooo..........',
  '...oNjo...oWjo..........',
  '...oNjo...oNjo..oooooo..',
  '...oNjo...oWjo..oNNNNjo.',
  '...oNjo...oNjo..oNjoooo.',
  '...oNjo...oWjo..oNjo....',
  '...oNjo...oNjo..oNjo....',
  '...oNjo...oNjo..oNjo....',
  '...oNjo...oNjo..oNjo....',
  '..ooooooooooooooooooo...',
  '.oLLLLLLLQQQLLLLLLLwLo..',
  'owwwwwwwwQYGQwwwwwwLwDo.',
  'owwwwwwwwQGdQwwwwwwLwDo.',
  'oDwwwwwwwQQQwwwwwwwLDDo.',
  'oDDDDDDDDQQQDDDDDDDDDDo.',
  '.okkkkkkkDDDkkkkkkkkko..',
  '..ooooooooooooooooooo...',
  '........................',
  '........................',
  '........................',
]);

// Smoke Bomb (item-icons-02): a real object — a dark cast-iron sphere with a steel filler cap seated on top (its cast
// shadow on the iron below it), a twisted rope fuse curving up-right out of the cap, a burning ember and a grey smoke
// wisp above it. Sphere curvature from four iron tones plus a double specular upper-left and an ink anchor shadow
// lower-right. Focal: the ember + smoke. Dark iron identity; the only lit colour is the ember.
const smokeBomb = () => grid([
  '.................onno...',
  '................onNnno..',
  '............oooooCooo...',
  '...........oQQQQCCo.....',
  '..........oQLLLoCo......',
  '........onjQLjo.........',
  '......oojnnjjjjoo.......',
  '.....oUUJJJJJJJuIo......',
  '....oUNUuuuuuuuuJIo.....',
  '...oUNNUuuuuuuuuuJIIo...',
  '...oUUUuuuuuuuuuuJJIo...',
  '..oUUuuuuuuuuuuuuJJIIo..',
  '..oUuuuuuuuuuuuuuJJIIo..',
  '..oUuuuuuuuuuuuuJJIIIo..',
  '..ouuuuuuuuuuuuJJJIIIo..',
  '..ouuuuuuuuuuuJJJIIIzo..',
  '..oJuuuuuuuuuJJJIIIzzo..',
  '...oJuuuuuuuJJJIIIzzo...',
  '...oJJuuuuuJJJIIIzzzo...',
  '....oJJJJJJJIIIIzzzo....',
  '.....oJJJIIIIIzzzzo.....',
  '.......ooooooooooo......',
  '........................',
  '........................',
]);

// Sealed Pouch (item-icons-02): a gathered green cloth sack — the mouth shows its folds (alternating lit / dark pleats),
// a brass cord cinches the neck and its two ends hang down the front, the body swells with a lit left and a deep shadow
// right (ink anchor low-right), and a big red wax seal with a stamped cross sits on the belly. Focal: the seal.
const sealedPouch = () => grid([
  '........oooooooo........',
  '.......oFeFeFeFeo.......',
  '......oFfeFfeFfeeo......',
  '......offfefffeffeo.....',
  '.......offfeffeffo......',
  '........offeffefo.......',
  '......oYGGGGGGGddo......',
  '....oFFGdfffffffffeeo...',
  '...oFFFGdffffffffffeeeo.',
  '..oFFFfGdffffffffffeeeo.',
  '..oFFffGdffffffffffeeeeo',
  '..oFfffGdfffffffffeeeeo.',
  '..offffooffffoooofeeeeo.',
  '..offffffffffoCCXXoeeeeo',
  '.oFfffffffffoCXxXoeeeeeo',
  '.oFfffffffffoXxxxoeeeeeo',
  '.offffffffffoXXxXoeeeeeo',
  '.offffffffffoxXXxoeeeeeo',
  '.oeffffffffffooooeeeeeeo',
  '..oeeffffffffeeeeezzzzo.',
  '...oeeeeeeeeeezzzzzzzo..',
  '.....ooooooooooooooo....',
  '........................',
  '........................',
]);

// Skeleton Key (item-icons-02): the ivory skull bow given real structure — brow dome lit top-left, cheeks, two deep
// sockets (darkest at their upper-left wall, a hint of light at the lower-right), a nasal cavity, a row of teeth
// along the jaw — and the gold shaft in three planes with two stepped bits. Focal: the skull's sockets.
// Vertical, narrow silhouette.
const skeletonKey = () => grid([
  '........oooooooo........',
  '......ooVVVVVVvvoo......',
  '.....oVVVVVVVVvvvvo.....',
  '....oVVVVVVVVvvvvvvo....',
  '....oVVokkVVVokkvvvo....',
  '....oVVkkkVVvkkkvvvo....',
  '....oVVkkDVVvkkDvvvo....',
  '.....oVVVVVkkvvvvvvo....',
  '.....oVVVVVkkvvvvvo.....',
  '......oVVVVvvvvvvo......',
  '.......oVoVoVovovo......',
  '.......oooGmmdoooo......',
  '.........oGmmdo.........',
  '.........oGmmdo.........',
  '.........oGmmdo.........',
  '.........oGmmdoooo......',
  '.........oGmmdGGmdo.....',
  '.........oGmmdddddo.....',
  '.........oGmmdoooo......',
  '.........oGmmdGGmdo.....',
  '.........oGmmdddddo.....',
  '.........oGmmdoooo......',
  '.........oGmmdo.........',
  '.........oooooo.........',
]);

// Tracking Rune (item-icons-02): a chunky matte stone tablet with real thickness — a lit top edge, a chipped
// upper-right corner, dark right and bottom faces — carved with a CYAN rune: an arrow running up-right with a chevron
// head, glowing in the groove (pale core, blue groove shadow, a faint halo on the stone) and a trail dot behind it.
// Focal: the glowing rune. Stone + magic lanes.
const trackingRune = () => {
  const g = blank();
  rect(g, 2, 2, 20, 18, 'u');                                 // top face (1 px over, the outline eats the edge)
  rect(g, 19, 2, 22, 4, '.'); put(g, 19, 4, 'u'); put(g, 20, 4, 'u'); // chipped upper-right corner
  rect(g, 19, 5, 20, 5, 'u');
  rect(g, 20, 6, 22, 19, 'J'); rect(g, 21, 7, 22, 19, 'I');   // right side face
  rect(g, 3, 18, 22, 20, 'J'); rect(g, 4, 19, 22, 20, 'I');   // bottom face
  rect(g, 3, 3, 17, 3, 'U'); rect(g, 3, 3, 3, 16, 'U');       // lit top + left edge of the top face
  rect(g, 16, 16, 19, 17, 'J');                               // grime in the lower-right of the top face
  // the rune: shaft from (7,14) to (14,7), chevron head: top bar (11..15, 6) and right bar (15, 6..10); groove shadow 'H'
  for (let i = 0; i <= 7; i++) { put(g, 7 + i, 14 - i, 'g'); put(g, 8 + i, 14 - i, 'H'); }
  for (let x = 11; x <= 15; x++) { put(g, x, 6, 'g'); put(g, x, 7, 'H'); }
  for (let y = 6; y <= 10; y++) { put(g, 15, y, 'g'); put(g, 16, y, 'H'); }
  put(g, 14, 7, 'g'); put(g, 15, 7, 'g');                     // the corner of the head stays solid
  for (const [x, y] of [[2, 17], [2, 18], [3, 18], [2, 9], [2, 10]]) put(g, x, y, '.'); // chipped lower-left corner, a notch on the left edge
  put(g, 3, 17, 'J'); put(g, 3, 9, 'J'); put(g, 3, 10, 'J'); // the breaks show the dark stone inside
  put(g, 5, 16, 'g'); put(g, 6, 16, 'H'); put(g, 5, 17, 'H');  // trail dot behind the arrow
  outline(g);
  return rows(g);
};

write('ui_item_smoke_bomb_01', smokeBomb());
write('ui_item_lockpick_set_01', lockpickSet());
write('ui_item_sealed_pouch_01', sealedPouch());
write('ui_item_skeleton_key_01', skeletonKey());
write('ui_item_tracking_rune_01', trackingRune());

// Shield (pass 4, owner: "stronger material definition, a distinctive emblem — a RuneCrawl item, not a stock shield"): the
// heater in dark wood PLANKS with grain, a STEEL rim with four rivets, and a GOLD rune emblem — ᚱ, the R of RuneCrawl —
// where the boss was. Pointed class; wood is wood.
const shield = () => {
  const g = blank();
  const inside = (x, y) => { if (y < 2 || y > 22) return false; const t = (y - 2) / 20; const half = t < 0.4 ? 9 : 9 * Math.cos(((t - 0.4) / 0.6) * Math.PI / 2); return Math.abs(x - 12) <= half; };
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inside(x, y)) g[y][x] = 'T';
  const edge = (x, y) => !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (inside(x, y) && (edge(x, y) || edge(x - 1, y) || edge(x + 1, y) || edge(x, y - 1) || edge(x, y + 1))) g[y][x] = (x < 12 || y < 4) ? 'N' : 'j'; // steel rim, lit top-left
  for (const [x, y] of [[5, 5], [18, 5], [5, 15], [18, 15]]) { put(g, x, y, 'W'); put(g, x + 1, y + 1, 'i'); } // rivets with a shadow
  recolor(g, 'T', 'L', (x, y) => x <= 11 && y <= 12);      // lit wood quarter
  recolor(g, 'T', 'w', (x, y) => x + y >= 28);             // wood shadow lower-right
  for (const x of [8, 16]) for (let y = 4; y <= 20; y++) if (g[y][x] === 'T' || g[y][x] === 'L') put(g, x, y, 'w'); // plank seams
  for (const [x, y] of [[6, 7], [6, 10], [10, 15], [10, 17], [14, 6], [18, 11]]) if ('TL'.includes(g[y][x])) put(g, x, y, g[y][x] === 'L' ? 'T' : 'w'); // grain ticks
  // the rune ᚱ in gold: a stem, a loop at the top, a leg kicking out lower-right
  rect(g, 10, 6, 11, 17, 'G'); rect(g, 10, 6, 10, 17, 'Y');
  for (const [x, y] of [[12, 6], [13, 7], [14, 8], [13, 9], [12, 10], [12, 11], [13, 12], [14, 13], [14, 14], [15, 15], [15, 16]]) { put(g, x, y, 'G'); }
  for (const [x, y] of [[12, 6], [13, 7], [12, 10]]) put(g, x, y, 'Y');
  put(g, 14, 9, 'm'); put(g, 15, 17, 'm');
  outline(g);
  return rows(g);
};

// Mirror Charm (pass 4, owner: "can read as a magnifying glass — unmistakable reflective surface, decorative frame"): an
// OVAL hand mirror in a scalloped gold frame with a hanging loop at the top, pale blue glass with a broad diagonal white
// reflection band and a star glint, a short handle. Taller than wide, ornate rim — no lens read.
const mirrorCharm = () => {
  const g = blank();
  put(g, 11, 0, 'G'); put(g, 12, 0, 'G'); put(g, 11, 1, 'Y'); put(g, 12, 1, 'm'); // hanging loop
  ellipse(g, 12, 10, 7.4, 8.2, 'm');                       // frame
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) put(g, Math.round(12 + 7.6 * Math.cos(a)), Math.round(10 + 8.4 * Math.sin(a)), 'm'); // scallop bumps
  recolor(g, 'm', 'G', (x, y) => x + y < 20);              // frame lit upper-left
  recolor(g, 'G', 'Y', (x, y) => x + y < 13);              // rim light
  recolor(g, 'm', 'd', (x, y) => x + y > 28);              // frame shade
  ellipse(g, 12, 10, 5, 5.8, 'y');                         // glass
  recolor(g, 'y', 'H', (x, y) => x + y > 23);              // glass shade lower-right
  recolor(g, 'H', 'h', (x, y) => x + y > 26);
  for (let t = 0; t <= 7; t++) { put(g, 8 + t, 13 - t, 'W'); put(g, 9 + t, 13 - t, 'W'); } // broad reflection band
  for (let t = 0; t <= 4; t++) put(g, 11 + t, 15 - t, 'W'); // second thinner band
  put(g, 9, 6, 'W'); put(g, 10, 5, 'W'); put(g, 9, 5, 'g'); put(g, 8, 5, 'W'); put(g, 9, 4, 'W'); // star glint
  rect(g, 11, 18, 13, 21, 'm'); rect(g, 11, 18, 11, 21, 'G'); rect(g, 10, 22, 14, 22, 'd'); put(g, 10, 22, 'G'); // handle + knob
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

// Recall Stone (pass 4, owner: "add a clear return arrow"): the polished slate disc with a glowing GREEN U-turn RETURN
// ARROW etched on it — up the right, across the top, down the left into an arrowhead. Flat-disc class.
const recallStone = () => {
  const g = blank();
  ellipse(g, 12, 14.5, 9.5, 5, 'i'); ellipse(g, 12, 11.5, 9.5, 6, 'n'); // dark thickness edge + top face
  recolor(g, 'n', 'N', (x, y) => ((x - 8.5) / 5) ** 2 + ((y - 9.5) / 2.6) ** 2 <= 1); // polished highlight
  recolor(g, 'n', 'j', (x, y) => x + y > 27);              // face shadow lower-right
  rect(g, 15, 8, 16, 15, 'F');                             // up the right leg
  rect(g, 8, 7, 16, 8, 'F');                               // across the top
  rect(g, 8, 8, 9, 10, 'F');                               // down the left leg into the head
  rect(g, 5, 11, 12, 11, 'F'); rect(g, 6, 12, 11, 12, 'F'); rect(g, 7, 13, 10, 13, 'F'); rect(g, 8, 14, 9, 14, 'F'); put(g, 8, 15, 'F'); put(g, 9, 15, 'F'); // solid arrowhead pointing down
  recolor(g, 'F', 'f', (x, y) => x >= 15 && y >= 12);      // the right leg's shaded end
  for (const [x, y] of [[8, 7], [9, 7], [8, 8], [5, 11], [6, 11]]) put(g, x, y, 'g'); // glow on the lit corner and the head's edge
  outline(g);
  return rows(g);
};

// Random Teleport (pass 4, owner: "make the teleport motif obvious — portal, spiral, displacement arrows"): a swirling
// VORTEX in the portal's own magenta — two spiral arms round a pale core — with two gold displacement arrows curling out
// of it in opposite directions (in here, out there). Vortex class; the only spiral in the bag.
const randomTeleport = () => {
  const g = blank();
  ellipse(g, 12, 12, 9.5, 9.5, 'l');                       // vortex disc, dark
  // two spiral arms (r grows with angle), drawn in the mid and light portal tones
  for (let a = 0; a < Math.PI * 2.6; a += 0.05) { const r = 1.5 + a * 1.05; for (const [off, ch] of [[0, 's'], [Math.PI, 's']]) { const x = Math.round(12 + r * Math.cos(a + off)), y = Math.round(12 + r * Math.sin(a + off)); if (g[y]?.[x] === 'l') g[y][x] = ch; } }
  for (let a = 0; a < Math.PI * 2.6; a += 0.05) { const r = 1.5 + a * 1.05; for (const off of [0, Math.PI]) { const x = Math.round(12 + r * Math.cos(a + off) - 0.6), y = Math.round(12 + r * Math.sin(a + off) - 0.6); if (g[y]?.[x] === 's' && a < Math.PI * 1.8) g[y][x] = 't'; } } // lit inner halves of the arms
  ellipse(g, 12, 12, 2, 2, '*'); put(g, 12, 12, 'W');      // the core
  recolor(g, 'l', 'M', (x, y) => x + y > 30);              // outer shade lower-right
  // gold displacement arrows: one leaving top-right, one leaving bottom-left
  for (const [x, y] of [[17, 5], [18, 4], [19, 3], [20, 2], [20, 4], [18, 2], [19, 2], [20, 3]]) put(g, x, y, 'G');
  for (const [x, y] of [[7, 19], [6, 20], [5, 21], [4, 22], [4, 20], [6, 22], [5, 22], [4, 21]]) put(g, x, y, 'G');
  put(g, 20, 2, 'Y'); put(g, 4, 22, 'Y');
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

// Boss Locator (pass 4, owner: "make the find-a-boss idea clearer — target / needle / marker + a boss symbol"): a dark
// iron TARGET ring with four red ticks and an ivory SKULL dead centre, red pin-points in its sockets. Ring-with-skull class.
const bossLocator = () => {
  const g = blank();
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const o = ((x - 12) / 10) ** 2 + ((y - 12) / 10) ** 2, i = ((x - 12) / 7.6) ** 2 + ((y - 12) / 7.6) ** 2; if (o <= 1 && i >= 1) g[y][x] = x + y < 22 ? 'u' : 'J'; } // iron ring, lit upper-left
  recolor(g, 'J', 'I', (x, y) => x + y > 31);              // ring shadow lower-right
  for (const [x0, y0, x1, y1] of [[11, 0, 12, 2], [11, 21, 12, 23], [0, 11, 2, 12], [21, 11, 23, 12]]) rect(g, x0, y0, x1, y1, 'C'); // red ticks N S W E
  for (const [x, y] of [[11, 0], [0, 11], [11, 21], [21, 11]]) put(g, x, y, 'c');
  for (const [x, y] of [[4, 4], [5, 4], [4, 5], [18, 4], [19, 4], [19, 5], [4, 18], [4, 19], [5, 19], [18, 19], [19, 19], [19, 18]]) put(g, x, y, 'U'); // diagonal ticks, steel
  ellipse(g, 12, 11, 5, 4.6, 'V');                         // skull cranium
  rect(g, 10, 14, 14, 16, 'V');                            // jaw
  recolor(g, 'V', 'v', (x, y) => x + y > 25);              // bone shade
  rect(g, 9, 9, 10, 11, 'k'); rect(g, 14, 9, 15, 11, 'k'); // sockets
  put(g, 9, 10, 'C'); put(g, 15, 10, 'C');                 // red pin-points
  put(g, 12, 12, 'k'); put(g, 12, 13, 'k');                // nose
  for (const x of [10, 12, 14]) put(g, x, 16, 'k');        // tooth gaps
  outline(g);
  return rows(g);
};

// Dungeon Compass (pass 4, owner: "practical / functional, apart from the ornate Ancient Compass"): a plain STEEL field
// compass — round steel case, flat crown, white dial, four bold ticks, a thick red / steel needle, steel pin. No brass.
const dungeonCompass = () => {
  const g = blank();
  rect(g, 10, 1, 14, 3, 'n'); rect(g, 10, 1, 13, 1, 'N');  // flat crown
  ellipse(g, 12, 12.5, 9.5, 9.5, 'j');                     // case: darker steel so the white dial stays under the 60 % highlight cap at 16 px
  recolor(g, 'j', 'n', (x, y) => x + y < 24);              // lit upper-left
  recolor(g, 'n', 'N', (x, y) => x + y < 17);              // rim light
  recolor(g, 'j', 'i', (x, y) => x + y > 31);              // shade lower-right
  ellipse(g, 12, 12.5, 6.2, 6.2, 'W');                     // dial
  recolor(g, 'W', 'N', (x, y) => x + y > 28);              // dial shadow lower-right
  rect(g, 12, 7, 12, 8, 'i'); rect(g, 12, 17, 12, 18, 'i'); rect(g, 6, 12, 7, 12, 'i'); rect(g, 17, 12, 18, 12, 'i'); // bold N S W E ticks
  rect(g, 11, 7, 13, 7, 'i');                              // N is marked wider
  for (let t = 0; t <= 5; t++) { put(g, 13 + t, 11 - t, 'C'); put(g, 13 + t, 12 - t, 'C'); put(g, 12 + t, 11 - t, 'C'); } // red half, NE, thick
  for (let t = 0; t <= 5; t++) { put(g, 11 - t, 13 + t, 'j'); put(g, 11 - t, 14 + t, 'j'); put(g, 12 - t, 13 + t, 'j'); } // steel half, SW
  put(g, 18, 6, 'c'); put(g, 18, 7, 'c'); rect(g, 12, 12, 12, 13, 'i'); put(g, 12, 12, 'N'); // tip light, pin
  outline(g);
  return rows(g);
};

// Ancient Compass (pass 4, owner: "ornate / mystical"): the worn brass astrolabe made precious — four small RED gems set
// in the outer ring, gold filigree dots between them, the tilted plate, the steel alidade, and a PURPLE glowing star at
// the pivot. Open-ring class.
const ancientCompass = () => {
  const g = blank();
  rect(g, 11, 1, 13, 2, 'G'); put(g, 12, 1, 'Y'); put(g, 12, 2, 'm'); // hanging loop
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const o = ((x - 12) / 10) ** 2 + ((y - 12.5) / 9.6) ** 2, i = ((x - 12) / 6.4) ** 2 + ((y - 12.5) / 6) ** 2; if (o <= 1 && i >= 1) g[y][x] = x + y < 22 ? 'G' : 'm'; } // outer ring, lit upper-left
  recolor(g, 'G', 'Y', (x, y) => x + y < 14);              // rim light
  recolor(g, 'm', 'd', (x, y) => x + y > 32);              // ring shadow lower-right
  for (const [x, y] of [[12, 4], [12, 21], [3, 12], [21, 12]]) { put(g, x, y, 'C'); put(g, x, y + 1, 'C'); } // four red gems set in the ring (one red: 12 colours)
  for (const [x, y] of [[6, 6], [18, 6], [6, 19], [18, 19]]) put(g, x, y, 'Y'); // filigree dots at the diagonals
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const o = ((x - 12) / 6.6) ** 2 + ((y - 12.5) / 3.4) ** 2; if (o <= 1 && g[y][x] === '.') g[y][x] = y < 12.5 ? 'd' : 'm'; } // tilted inner plate
  rect(g, 8, 12, 16, 13, 'i'); rect(g, 9, 12, 15, 12, 'j'); // the plate's engraved slot, dark steel
  line(g, 6, 18, 18, 6, 'n'); line(g, 7, 18, 18, 7, 'j');  // steel alidade across the opening
  rect(g, 11, 12, 13, 13, 'Z'); put(g, 12, 11, 'Z'); put(g, 12, 14, 'Z'); put(g, 10, 12, 'O'); put(g, 14, 13, 'O'); put(g, 12, 12, 'W'); // purple star, white heart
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

// Cartographer's Ink (pass 4, owner: "larger feather, clearer bottle neck, stronger separation"): a tall glass bottle of
// dark INK on the left — wide shoulder, narrow neck, cork — and a broad WHITE plume on the right leaning away from it,
// its brass nib dipped in the bottle's mouth. Two shapes, two materials, one gesture.
const cartographersInk = () => {
  const g = blank();
  rect(g, 2, 13, 11, 22, 'z'); for (const [x, y] of [[2, 13], [11, 13], [2, 22], [11, 22]]) put(g, x, y, '.'); // bottle body (rounded)
  recolor(g, 'z', 'b', (x, y) => x <= 5 && y <= 19);       // ink sheen left
  rect(g, 3, 14, 3, 18, 'h'); put(g, 4, 14, 'h');          // glass highlight
  rect(g, 4, 11, 9, 12, 'n'); rect(g, 4, 11, 4, 12, 'N');  // shoulder
  rect(g, 5, 8, 8, 10, 'n'); rect(g, 5, 8, 5, 10, 'N'); put(g, 8, 9, 'j'); // the neck, narrow
  rect(g, 4, 5, 9, 7, 'T'); rect(g, 4, 5, 7, 5, 'Q'); put(g, 9, 7, 'w'); // cork
  // the plume: a broad leaf-shaped feather leaning up-right from the bottle's mouth, 5–6 px wide at the middle
  const spine = (t) => [10 + t * 1.1, 11 - t]; // t 0..10 from the nib up to the tip
  for (let t = 0; t <= 10; t++) { const [fx, fy] = spine(t); const x = Math.round(fx), y = Math.round(fy); const half = t < 2 ? 0 : t < 8 ? 2.6 : 1.4; for (let dx = -Math.round(half); dx <= Math.round(half); dx++) put(g, x + dx, y, dx < 0 ? 'W' : 'N'); put(g, x + Math.round(half), y, 'n'); }
  for (let t = 2; t <= 10; t++) { const [fx, fy] = spine(t); put(g, Math.round(fx), Math.round(fy), 'j'); } // the dark shaft
  put(g, 22, 0, 'W'); put(g, 21, 1, 'W'); put(g, 22, 1, 'N'); // tip
  rect(g, 8, 10, 9, 11, 'G'); put(g, 9, 11, 'Y'); put(g, 7, 9, 'G'); // brass nib into the neck
  outline(g);
  return rows(g);
};

// Treasure Map (item-icons-02): an unrolled parchment chart between two wooden rollers — each roller a cylinder with a
// lit top, a dark underside and its spiral end showing — the sheet pale and fibrous (two parchment tones in uneven
// patches), a blue coastline with sea in the lower-left, a dotted ink route, a tiny compass rose, and the red X.
// Rollers overlap the sheet (depth); the sheet casts a shadow onto the lower roller. Focal: the red X.
const treasureMap = () => {
  const g = blank();
  rect(g, 3, 4, 20, 19, 'a');                                 // the sheet
  for (const [x, y] of [[5, 6], [6, 6], [12, 7], [13, 7], [16, 10], [8, 12], [9, 12], [15, 15], [16, 15], [7, 16], [18, 6], [11, 17]]) put(g, x, y, 'p'); // fibre patches
  for (let y = 11; y <= 18; y++) for (let x = 4; x <= 4 + Math.max(0, Math.round((y - 11) * 0.9)); x++) put(g, x, y, 'H'); // sea
  for (let y = 11; y <= 18; y++) put(g, 4 + Math.max(0, Math.round((y - 11) * 0.9)), y, 'h'); // coastline (deeper blue edge)
  put(g, 5, 14, 'y'); put(g, 4, 17, 'y');                     // wave glints
  for (const [x, y] of [[8, 8], [9, 9], [10, 10], [11, 11], [12, 12], [13, 13]]) if ((x + y) % 2 === 0) put(g, x, y, 'z'); // dotted route
  for (const [x, y] of [[13, 13], [14, 14], [15, 15], [16, 14], [17, 13], [15, 13], [14, 16], [13, 17], [16, 16], [17, 17]]) put(g, x, y, 'C'); // red X at (15,15)
  for (const [x, y] of [[14, 13], [16, 15], [17, 16]]) put(g, x, y, 'X'); // the X's shadow side
  put(g, 17, 7, 'z'); put(g, 16, 8, 'z'); put(g, 18, 8, 'z'); put(g, 17, 9, 'z'); put(g, 17, 8, 'A'); // compass rose
  // rollers: top (y 2..5) and bottom (y 18..21), 1 px wider than the sheet each side; lit top, dark underside, spiral ends
  for (const [y0, dark] of [[2, false], [18, true]]) {
    rect(g, 1, y0, 22, y0 + 3, 'L'); rect(g, 1, y0, 22, y0, 'Q'); rect(g, 1, y0 + 3, 22, y0 + 3, 'D');
    if (dark) rect(g, 3, y0, 20, y0, 'L');                    // the sheet's shadow falls on the lower roller's top
    put(g, 1, y0 + 1, 'o'); put(g, 2, y0 + 1, 'D'); put(g, 2, y0 + 2, 'L'); put(g, 1, y0 + 2, 'D'); // left spiral end
    put(g, 22, y0 + 1, 'D'); put(g, 21, y0 + 1, 'o'); put(g, 21, y0 + 2, 'D'); put(g, 22, y0 + 2, 'L'); // right end
  }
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

// Thief's Hand (pass 4, owner: "the hand reads, but not the theft — clearly grabbing loot"): a dark leather glove closing
// round a BIG gold coin — the coin fills the palm, four fingers curl down over its top, the thumb hooks up from below.
const thiefsHand = () => {
  const g = blank();
  rect(g, 5, 8, 17, 18, 'J');                              // palm behind the coin
  rect(g, 7, 19, 15, 21, 'I'); rect(g, 7, 19, 15, 19, 'u'); // cuff
  ellipse(g, 11.5, 12.5, 5.6, 5.6, 'G');                   // the coin, big
  recolor(g, 'G', 'Y', (x, y) => x + y < 21);              // coin lit upper-left
  recolor(g, 'G', 'm', (x, y) => x + y > 27);              // coin shade
  ellipse(g, 11.5, 12.5, 3.2, 3.2, 'm'); recolor(g, 'm', 'd', (x, y) => y >= 13 && x >= 11 && ((x - 11.5) / 3.2) ** 2 + ((y - 12.5) / 3.2) ** 2 <= 1); // the coin's embossed disc
  put(g, 11, 11, 'G'); put(g, 12, 11, 'G'); put(g, 11, 12, 'G'); // emboss light
  // fingers curling over the coin from the top: four 3-px fingers with gaps, tips at the coin's middle
  for (const [x0, top, tip] of [[4, 6, 12], [8, 4, 13], [12, 4, 13], [16, 6, 12]]) { rect(g, x0, top, x0 + 2, tip, 'J'); rect(g, x0, top, x0, tip, 'u'); rect(g, x0 + 2, top + 1, x0 + 2, tip, 'I'); put(g, x0 + 1, tip, 'I'); }
  for (const x of [7, 11, 15]) rect(g, x, 3, x, 8, '.');   // gaps between the fingers
  rect(g, 17, 15, 20, 17, 'J'); rect(g, 15, 17, 20, 18, 'J'); rect(g, 17, 15, 20, 15, 'u'); put(g, 20, 18, 'I'); // thumb hooking under from the right
  outline(g);
  return rows(g);
};

// Curse of Burden (pass 4, owner: "visibly a cursed weight — chained burden"): a BALL AND CHAIN — dark iron ball low-right
// with PURPLE glowing cracks and a curse glyph, a chain of steel links rising to an open manacle upper-left. Burden class.
const curseOfBurden = () => {
  const g = blank();
  ellipse(g, 14.5, 15.5, 7, 7, 'J');                       // the ball
  recolor(g, 'J', 'u', (x, y) => ((x - 12) / 3.2) ** 2 + ((y - 12.5) / 3) ** 2 <= 1); // lit plane upper-left
  recolor(g, 'J', 'I', (x, y) => x + y > 33);              // shadow lower-right
  put(g, 11, 11, 'U');                                     // specular
  // glowing cracks: a jagged purple line across the ball and a short branch
  for (const [x, y] of [[9, 17], [10, 17], [11, 16], [12, 16], [13, 15], [14, 15], [15, 16], [16, 16], [17, 17], [18, 18], [19, 18], [14, 14], [14, 13], [15, 12]]) put(g, x, y, 'O');
  for (const [x, y] of [[12, 16], [14, 15], [17, 17]]) put(g, x, y, 'Z'); // crack cores
  for (const [x, y] of [[13, 19], [14, 19], [15, 19], [13, 20], [15, 20], [14, 21]]) put(g, x, y, 'M'); // curse glyph below the crack, dark purple
  put(g, 14, 20, 'Z');
  // chain: links from the ball's top-left up to the manacle
  for (const [x, y] of [[9, 10], [8, 9], [7, 8], [6, 7]]) { put(g, x, y, 'n'); put(g, x - 1, y, 'j'); put(g, x, y - 1, 'N'); }
  put(g, 10, 11, 'n');
  ellipse(g, 4, 4, 3.6, 3.2, 'n'); ellipse(g, 4, 4, 1.8, 1.5, '.'); // the manacle: an open iron cuff
  recolor(g, 'n', 'N', (x, y) => x + y < 6);               // cuff lit
  recolor(g, 'n', 'j', (x, y) => x + y > 10 && y < 8);     // cuff shade
  put(g, 6, 2, '.'); put(g, 7, 3, '.');                    // the cuff's open gap
  outline(g);
  return rows(g);
};

// Cloak (pass 5, owner's reference image 2026-10-03 — "exactly like in the image, lower fidelity to fit the design"): the
// reference downscaled to the 24-px grid and cleaned by hand. A hood with a rounded peak, its dark hollow a little LEFT of
// centre so the right side of the hood shows as purple cloth with one darker fold; a gold rim along the hollow's edge
// that runs on into a V of gold trim at the chest; two wings of royal PURPLE cloth opening over an ink interior that
// widens to the hem; gold trim along both hems with a notch in each; lit left wing (Z), shadowed right wing (M).
// Bell-drape class; cloth lane (soft value steps, no hard specular). 7 colours.
const cloak = () => [
  '........................',
  '..........oooo..........',
  '........ooZZZOoo........',
  '.......oZZZOOOOMo.......',
  '......oZGGGGOOOMOo......',
  '.....oZGzzzzGOOMOOo.....',
  '.....oGzzzzzzGOMOOo.....',
  '....oGzzzzzzzGOOMOOo....',
  '....oGzzzzzzzGOMOOOo....',
  '....oGzzzzzzzGOMOOOo....',
  '....oGGzzzzzGdOMOOOo....',
  '....oZOGGGGGGdOOMOOMo...',
  '...oZZOOOOGdGOOMMMMMMo..',
  '...oZZOOOOGzdOOMMMMMMo..',
  '...oZZOOOOGzzdOOMMMMMo..',
  '..oZZZOOOOGzzdOOMMMMMMo.',
  '..oZZZOOOGzzzzdOOMMMMMo.',
  '..oZZOOOOGzzzzdOOMMMMMo.',
  '..oZZOOOOGzzzzzdOMMMMMo.',
  '.oZZZOOOGzzzzzzdOMMMMMMo',
  '.oZZOOOOGzzzzzzdOOMMMMMo',
  '.oGGGGoGGzzzzzzoddoddddo',
  '..oooo.oooooooooo.ooooo.',
  '........................',
];

// Lucky Coin (item-icons-02, v3): a MINTED gold coin tilted toward the viewer — a continuous raised RIM all the way round
// (brass crown upper-left, worn dark lower-right), a recessed face lit upper-left and turning away lower-right, a
// four-leaf clover struck in green enamel relief with a dark groove round each leaf and a stem, and the coin's reeded
// EDGE below the face over a dark underside. Focal: the clover in its rim. Gold because the coin is gold.
const luckyCoin = () => {
  const g = blank();
  const face = (x, y) => ((x - 11.5) / 11) ** 2 + ((y - 10) / 6.6) ** 2;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (face(x, y) <= 1) put(g, x, y, 'm');
  // rim: the outer band of the oval, lit upper-left → dark lower-right
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const f = face(x, y); if (f <= 1 && f > 0.62) put(g, x, y, x + (y - 3) * 1.1 < 12 ? 'Y' : x + (y - 3) * 1.1 < 22 ? 'G' : 'd'); }
  recolor(g, 'm', 'G', (x, y) => face(x, y) <= 0.62 && x + (y - 3) * 1.1 < 10);   // lit face upper-left
  recolor(g, 'm', 'd', (x, y) => face(x, y) <= 0.62 && x + (y - 3) * 1.1 > 24);   // face turning away
  put(g, 6, 5, 'A'); put(g, 7, 5, 'A'); put(g, 5, 6, 'A');                        // specular on the rim's crown
  // clover: four leaves round (11.5, 10.5), each 3 × 3 with a dark groove, stem down-right
  for (const [cx, cy, lit] of [[9, 8, 'F'], [14, 8, 'f'], [9, 13, 'f'], [14, 13, 'e']]) {
    rect(g, cx - 1, cy - 1, cx + 1, cy + 1, lit); put(g, cx + 1, cy + 1, 'e'); put(g, cx - 1, cy - 1, lit === 'e' ? 'f' : 'F');
  }
  put(g, 11, 10, 'e'); put(g, 12, 10, 'e'); put(g, 11, 11, 'e'); put(g, 12, 11, 'e'); // the clover's heart
  put(g, 16, 15, 'e'); put(g, 17, 16, 'e');                                          // stem
  // the reeded edge under the face (rows 17–18) and its dark underside (19)
  for (let x = 3; x <= 20; x++) if (face(x, 16) <= 1 || face(x, 15) <= 1) { put(g, x, 17, x % 2 ? 'd' : 'k'); put(g, x, 18, 'k'); }
  outline(g);
  return rows(g);
};

// Greedy Hands (pass 4, owner: "two grasping hands, not claws — treasure between them"): a big RED gem on gold coins in the
// middle; two PALE hands reach in from the left and the right, three 2-px fingers each separated by transparent gaps (the
// outline draws every finger), fingertips closing on the gem; dark cuffs at the edges.
const greedyHands = () => {
  const g = blank();
  ellipse(g, 12, 17, 5, 2.2, 'G'); ellipse(g, 12, 19, 5.5, 2, 'm'); recolor(g, 'G', 'Y', (x, y) => x <= 11 && y <= 16); // coins
  for (let y = 6; y <= 15; y++) { const half = y <= 9 ? (y - 5) * 1.1 : 4.4 - (y - 10) * 0.7; rect(g, Math.round(12 - half), y, Math.round(12 + half), y, 'C'); } // gem
  recolor(g, 'C', 'X', (x, y) => x + y > 25);              // gem shade (no pale red: 12 colours)
  put(g, 11, 7, 'W'); put(g, 10, 8, 'W');                  // glint
  rect(g, 0, 10, 4, 18, 'p'); rect(g, 19, 10, 23, 18, 'p'); // palms at the edges
  recolor(g, 'p', 'a', (x, y) => y <= 12);                 // lit tops
  rect(g, 0, 19, 3, 22, 'J'); rect(g, 20, 19, 23, 22, 'J'); rect(g, 0, 19, 3, 19, 'u'); rect(g, 20, 19, 23, 19, 'u'); // cuffs
  for (const [y0, len] of [[9, 5], [12, 6], [15, 5]]) { rect(g, 5, y0, 4 + len, y0 + 1, 'a'); rect(g, 5, y0 + 1, 4 + len, y0 + 1, 'p'); put(g, 4 + len, y0, 'q'); put(g, 4 + len, y0 + 1, 'q'); } // left fingers
  for (const [y0, len] of [[9, 5], [12, 6], [15, 5]]) { rect(g, 19 - len, y0, 18, y0 + 1, 'a'); rect(g, 19 - len, y0 + 1, 18, y0 + 1, 'q'); put(g, 19 - len, y0, 'q'); } // right fingers
  for (const y of [11, 14]) { for (let x = 5; x <= 10; x++) if (g[y][x] !== 'C' && g[y][x] !== 'X' && g[y][x] !== 'c') put(g, x, y, '.'); for (let x = 14; x <= 18; x++) if (g[y][x] !== 'C' && g[y][x] !== 'X' && g[y][x] !== 'c') put(g, x, y, '.'); } // gaps between the fingers
  outline(g);
  return rows(g);
};

// Scavenger Bag (pass 4, owner: "distinctive strap, visible scavenged objects sticking out"): the open burlap sack with
// a leather STRAP and brass buckle across it, a stitched patch, and three things poking out of the mouth — an ivory bone,
// a brass goblet and a red rag. Open-sack class.
const scavengerBag = () => {
  const g = blank();
  ellipse(g, 12, 16, 9, 6.5, 'q');                         // body
  rect(g, 6, 9, 18, 13, 'q');                              // upper body to the mouth
  recolor(g, 'q', 'p', (x, y) => ((x - 8.5) / 5) ** 2 + ((y - 14) / 5) ** 2 <= 1); // lit upper-left
  recolor(g, 'q', 'T', (x, y) => x + y > 31);              // shadow lower-right (burlap shade)
  line(g, 15, 13, 16, 20, 'T');                            // a fold
  ellipse(g, 12, 8, 6.5, 2.6, 'w'); ellipse(g, 12, 8.5, 5, 1.6, 'k'); // the open mouth: dark inside
  for (const x of [6, 9, 12, 15, 18]) put(g, x, 6, 'q');   // gathered rim pleats
  rect(g, 5, 10, 19, 10, 'L'); rect(g, 5, 11, 19, 11, 'Q'); // rope tie
  // leather strap: a diagonal band across the body with a brass buckle
  for (let t = 0; t <= 12; t++) { const x = 4 + t, y = 20 - Math.round(t * 0.75); put(g, x, y, 'T'); put(g, x, y - 1, 'L'); put(g, x, y - 2, 'T'); }
  rect(g, 9, 15, 10, 17, 'G'); put(g, 9, 15, 'Y'); put(g, 10, 16, 'm'); // buckle
  rect(g, 14, 15, 17, 18, 'p'); for (const [x, y] of [[14, 15], [17, 18], [17, 15], [14, 18]]) put(g, x, y, 'T'); // stitched patch
  // things poking out: a bone up-right, a brass goblet up-left, a red rag over the rim
  line(g, 11, 8, 16, 3, 'V'); line(g, 12, 8, 17, 3, 'V'); line(g, 13, 8, 18, 3, 'V'); rect(g, 16, 1, 19, 2, 'V'); put(g, 19, 3, 'V'); put(g, 15, 1, 'V'); // bone (one ivory: colour budget)
  rect(g, 7, 3, 9, 4, 'Y'); rect(g, 7, 5, 9, 6, 'G'); put(g, 8, 7, 'm'); put(g, 9, 6, 'm'); // goblet
  for (const [x, y] of [[4, 8], [4, 9], [3, 10], [3, 11], [4, 12], [5, 9], [5, 10]]) put(g, x, y, 'C'); // red rag hanging over the left rim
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

// Blood Contract (pass 4, owner: "push the blood — stronger seal, bloody signature, smear, drops"): the vertical parchment
// with ink text, a big RED wax SEAL low-left, a bloody three-finger SMEAR dragged across the lower half, drips running off
// the torn bottom edge and a splatter. Vertical-sheet class.
const bloodContract = () => {
  const g = blank();
  rect(g, 5, 1, 18, 20, 'a');                              // sheet
  recolor(g, 'a', 'A', (x, y) => x <= 7 || y <= 3);        // lit top-left
  recolor(g, 'a', 'p', (x, y) => x >= 17 || y >= 18);      // shadow right / bottom
  for (const [x, y] of [[5, 20], [7, 20], [8, 20], [11, 20], [13, 20], [14, 20], [16, 20], [18, 20], [18, 19], [5, 19]]) put(g, x, y, '.'); // torn bottom
  put(g, 18, 1, '.'); put(g, 17, 1, 'q');                  // dog-eared corner
  for (const y of [5, 8]) line(g, 7, y, 16, y, 'z'); line(g, 7, 11, 12, 11, 'z'); // ink text
  // the smear: three red finger streaks dragged down-right across the lower half
  for (const [x0, y0] of [[8, 12], [11, 12], [14, 12]]) { line(g, x0, y0, x0 + 2, y0 + 5, 'X'); line(g, x0 + 1, y0, x0 + 3, y0 + 5, 'C'); }
  recolor(g, 'C', 'X', (x, y) => y >= 16 && x >= 13);
  ellipse(g, 8, 16.5, 2.9, 2.9, 'C'); recolor(g, 'C', 'x', (x, y) => x + y > 25 && ((x - 8) / 2.9) ** 2 + ((y - 16.5) / 2.9) ** 2 <= 1); put(g, 7, 15, 'c'); put(g, 8, 16, 'x'); put(g, 7, 16, 'x'); put(g, 8, 17, 'x'); // wax seal with a pressed mark
  for (const [x, y] of [[15, 19], [15, 20], [15, 21], [15, 22], [11, 19], [11, 20], [11, 21]]) put(g, x, y, 'X'); put(g, 15, 22, 'C'); put(g, 11, 21, 'C'); // drips off the torn edge
  put(g, 16, 3, 'X'); put(g, 14, 2, 'X');                  // splatter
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

// Mimic Lure (pass 4, owner: "make the bait explicit — a dangling shiny object"): a steel HOOK on a line from the top with
// a big faceted GOLD gem dangling from it, white sparkles round the gem (shiny = bait), one red glint — "come and bite".
const mimicLure = () => {
  const g = blank();
  for (let y = 0; y <= 3; y++) put(g, 10, y, 'N');          // the line
  rect(g, 10, 4, 11, 7, 'n'); rect(g, 12, 7, 13, 8, 'n'); rect(g, 14, 5, 15, 7, 'n'); put(g, 15, 4, 'N'); put(g, 14, 3, 'N'); // the hook: down, curve right, back up to a barb
  put(g, 10, 4, 'N'); put(g, 12, 8, 'j'); put(g, 13, 8, 'j');
  // the gem hangs from the bend of the hook by a tiny gold ring
  put(g, 11, 8, 'G'); put(g, 12, 9, 'G'); put(g, 11, 9, 'Y');
  const gem = (x, y) => Math.abs(x - 12) + Math.abs(y - 15) * 0.9 <= 6 && y >= 10 && y <= 21;
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) if (gem(x, y)) g[y][x] = (x <= 11 && y <= 14) ? 'Y' : (x + y >= 30) ? 'd' : (x >= 13 && y >= 15) ? 'm' : 'G'; // faceted gold gem
  rect(g, 6, 14, 18, 14, 'Y'); recolor(g, 'Y', 'G', (x, y) => y === 14 && x >= 13); // the girdle line
  put(g, 9, 12, 'W'); put(g, 10, 11, 'W');                 // specular
  for (const [x, y] of [[3, 11], [4, 11], [3, 10], [3, 12], [20, 18], [21, 18], [20, 17], [20, 19], [19, 9], [5, 20]]) put(g, x, y, 'W'); // sparkles
  put(g, 14, 17, 'C');                                     // one red glint in a facet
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
const METALS = { // crown Y / specular A / lit G / mid m / shadow d → the metal's own five steps
  iron: { '#d0a048': '#8a8178', '#e3c590': '#8a8178', '#b8923c': '#8a8178', '#8e6e2c': '#6a625a', '#7a5c28': '#4b4642' },
  steel: { '#d0a048': '#cfd4d8', '#e3c590': '#cfd4d8', '#b8923c': '#a6adb5', '#8e6e2c': '#7f8791', '#7a5c28': '#5a6069' },
};
for (const [metal, map] of Object.entries(METALS)) for (const size of ['']) { // item-icons-02: _m / _s via sprite-scale (scripts/icons-scale.sh)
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
