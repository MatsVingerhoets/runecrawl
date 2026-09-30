// Boss kit part 1 (art/BOSS-ROOM.md, owner 2026-09-29): the boss room's imposing back wall, authored on the room kit's
// own wall tones so it belongs to the same tileset. Twice the height of a room's top band (24 authored = 48 on screen):
// heavy cornice · two carved glyph registers that face the centre (mirrored, as on ceremonial walls) · two engaged
// pilasters with lotus capitals · a winged sun disk over the centre (faded-red accent, the kit's accent row) · a double
// course of staggered blocks · the 2-px base line. Mirror-symmetric about the vertical centre line.
// Plus the 24-authored-tall top corners that frame it. ×2 on screen.
// Usage: node scripts/boss-kit.mjs  → art/gen/boss_wall_top_01.png, boss_corner_tl_01.png, boss_corner_tr_01.png, boss_path_01.png, boss_dais_01.png, boss_pillar_01.png, boss_pillar_broken_01.png, boss_brazier_01.png (+ _f1…_f3), boss_sunglow_01_f1…_f5.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const K = { // the kit's wall tones (wall_top_01 / corner_tl_01), nothing else — plus the accent row, in tiny amounts
  light: '#896a3e', block: '#745c3a', warm: '#6a512e', carve: '#5f4828', deep: '#543e23', shade: '#443118',
  shadow: '#352615', joint: '#2b1f10', line: '#2c1f10', red: '#a53f2a', teal: '#5b7d8a',
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (W, H) => {
  const png = new PNG({ width: W, height: H });
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  return { png, put, rect };
};
const rnd = (seed) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

// glyphs, 5 rows tall, drawn facing right (toward the centre on the left half; the right half is the mirror image)
const GLYPHS = [
  ['.#.', '#.#', '.#.', '###', '.#.'], // ankh
  ['.#', '##', '.#', '.#', '.#'], // reed
  ['.##.', '##.#', '.##.', '.#..', '#.#.'], // bird
  ['.##..', '#..#.', '.##.#', '..#..', '.#...'], // eye
  ['###', '.#.', '###', '.#.', '###'], // djed
  ['.#.', '##.', '.##', '.#.', '##.'], // seated figure
  ['....', '#.#.', '.#.#', '....', '#.#.'], // water
];

function backWall() {
  const W = 168, H = 24, AXIS = W / 2; // mirror axis between x 83 and 84
  const { png, put } = canvas(W, H);
  const half = []; // draw the left half, then mirror it
  const set = (x, y, c) => { if (x >= 0 && x < AXIS) half.push([x, y, c]); };
  const fill = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, c); };

  // cornice: a heavier moulding than a room's single lit row
  fill(0, 0, AXIS, 1, K.light); fill(0, 1, AXIS, 1, K.block); fill(0, 2, AXIS, 1, K.line);
  // the frieze panel with two registers, divider line, dark band + joint below (as in wall_top_01)
  fill(0, 3, AXIS, 12, K.light);
  fill(0, 9, AXIS, 1, K.carve);
  fill(0, 15, AXIS, 1, K.deep); fill(0, 16, AXIS, 1, K.joint);
  // glyph registers (rows 4–8 and 10–14), between the outer edge and the left pilaster
  const r = rnd(29);
  for (const top of [4, 10]) {
    for (let x = 2; x < 44; ) {
      const g = GLYPHS[Math.floor(r() * GLYPHS.length)];
      if (x + g[0].length > 44) break;
      g.forEach((row, dy) => [...row].forEach((ch, dx) => { if (ch === '#') set(x + dx, top + dy, (dx + dy) % 3 ? K.deep : K.carve); }));
      x += g[0].length + 2 + (r() < 0.25 ? 2 : 0);
    }
  }
  // engaged pilaster with a lotus capital (x 46–53), carved flute down the middle
  const P = 46;
  fill(P, 3, 8, 13, K.block); fill(P, 3, 1, 13, K.line); fill(P + 7, 3, 1, 13, K.line);
  fill(P + 1, 5, 1, 11, K.light); fill(P + 4, 6, 1, 9, K.deep);
  fill(P - 1, 3, 10, 1, K.warm); fill(P - 1, 4, 10, 1, K.carve); // capital, one pixel wider each side
  fill(P, 15, 8, 1, K.shade);
  // the centre panel between the pilasters: a winged sun disk (rows 5–13). The wings are ENGRAVED like the glyphs —
  // lines and feather ticks with the light panel showing between them (a filled wing reads as a dark smudge) — the
  // upper edge longest, rising to the tip; the disk is round, the only accent colour on the wall
  for (let x = 60; x < 79; x++) set(x, 7, K.carve); // upper edge of the wing
  set(59, 6, K.carve); set(58, 6, K.carve); // the tip curls up
  for (let x = 61; x < 79; x += 2) set(x, 8, K.deep); // first row of feathers
  for (let x = 62; x < 79; x++) set(x, 9, K.deep); // the wing's middle line
  for (let x = 64; x < 79; x += 3) { set(x, 10, K.deep); set(x, 11, K.carve); } // long flight feathers
  for (let x = 67; x < 79; x++) set(x, 12, K.carve); // lower edge, shortest
  // disk (8 wide on the axis, round): rows 7–12, the corners cut; a carved rim, one worn pixel
  fill(82, 6, 2, 1, K.carve); set(80, 7, K.carve); set(81, 7, K.carve); fill(79, 8, 1, 3, K.carve); set(80, 11, K.carve); set(81, 11, K.carve); fill(82, 12, 2, 1, K.carve);
  fill(82, 7, 2, 1, K.red); fill(80, 8, 4, 3, K.red); fill(82, 11, 2, 1, K.red); set(81, 8, K.warm);
  set(78, 6, K.deep); set(78, 12, K.deep); // two uraei (cobras) coming off the disk
  // double course of blocks, staggered, a block centred on the axis in the upper course and a joint on it in the lower
  for (const [y0, off] of [[17, 8], [20, 0]]) {
    fill(0, y0, AXIS, 1, K.light); fill(0, y0 + 1, AXIS, 2, K.block);
    for (let x = 0; x < AXIS; x++) {
      const d = AXIS - 1 - x; // distance from the axis
      if ((d + off) % 16 === 0) { set(x, y0, K.joint); set(x - 1, y0, K.joint); set(x, y0 + 1, K.joint); set(x, y0 + 2, K.joint); set(x - 1, y0 + 2, K.shadow); }
      if ((d + off) % 16 === 5) set(x, y0 + 2, K.shade); // a worn block edge now and then, as on the room band
    }
  }
  fill(0, 23, AXIS, 1, K.line); // the solid base line where wall meets floor
  for (const [x, y, c] of half) { put(x, y, c); put(W - 1 - x, y, c); }
  return png;
}

/** 8 × 24 corner that frames the tall wall: the cornice rows, a block column with joints, the base line. */
function corner(left) {
  const { png, rect, put } = canvas(8, 24);
  rect(0, 0, 8, 1, K.light); rect(0, 1, 8, 1, K.block); rect(0, 2, 8, 1, K.line);
  rect(0, 3, 8, 20, K.block);
  const outer = left ? 0 : 7, lit = left ? 6 : 1;
  rect(outer, 0, 1, 24, K.line); rect(lit, 3, 1, 20, K.light);
  for (const y of [9, 16]) { rect(0, y, 8, 1, K.joint); put(lit, y + 1, K.shade); }
  rect(0, 23, 8, 1, K.line);
  return png;
}

// Boss kit part 2: the processional path, inlaid in the floor from the back wall to the bottom wall (the dais will
// cover its top end). Opaque slabs in the FLOOR's own tones (a tint over the floor tile would let its joints show
// through): two thin border lines — a dark joint and a lit inner edge — then full-width slabs with fine joints, every
// other one with a small inlaid lozenge. Low contrast by design: it must stay quieter than the boss, label and tokens.
const F = { light: '#715836', mid: '#6a512f', base: '#634b2b', low: '#5c4527', dark: '#523c20', joint: '#48351e' };
function path() {
  const W = 24, H = 152, SLAB = 12;
  const { png, put, rect } = canvas(W, H);
  const r = rnd(7);
  for (let y = 0; y < H; y++) for (let x = 0; x < W / 2; x++) { // stone speckle, mirrored so the path stays symmetric
    const c = r() < 0.18 ? F.low : r() < 0.1 ? F.mid : F.base;
    put(x, y, c); put(W - 1 - x, y, c);
  }
  for (const x of [0, W - 1]) rect(x, 0, 1, H, F.joint); // border: dark joint line…
  for (const x of [1, W - 2]) rect(x, 0, 1, H, F.light); // …and a lit inner edge, the path set a hair above the floor
  for (let y = SLAB; y < H; y += SLAB) { rect(2, y, W - 4, 1, F.joint); rect(2, y + 1, W - 4, 1, F.mid); } // slab joints, lit lip below
  for (let k = 0, y = SLAB / 2; y < H; k++, y += SLAB) if (k % 2) { // inlaid lozenge in every other slab
    const cx = W / 2;
    put(cx - 1, y - 2, F.dark); put(cx, y - 2, F.dark);
    rect(cx - 2, y - 1, 4, 1, F.dark); put(cx - 1, y - 1, F.low); put(cx, y - 1, F.low);
    rect(cx - 2, y, 4, 1, F.dark); put(cx - 1, y, F.low); put(cx, y, F.low);
    put(cx - 1, y + 1, F.dark); put(cx, y + 1, F.dark);
  }
  return png;
}

// Boss kit part 3: the dais, the room's focal point. Flush against the back wall under the sun disk, steps on the
// front and both sides, strictly top-down. It reads as RISING stone, not as nested frames (first take): the treads
// step up in tone (lowest #6a512e → #745c3a → the top platform in #896a3e with sparse wear, the lightest tone in any room, as on the wall panels),
// each step's edge is a lit nosing over a 2-px riser (#543e23 / #443118), a few long slab joints instead of ticks,
// the platform plain but for four corner marks — the boss stands on it. Mirror-symmetric; kit wall tones only.
function dais() {
  const W = 80, H = 40, STEP = 5, AXIS = W / 2; // platform 60 × 30 authored = 120 × 60 on screen: room for an 80-px-wide boss (owner: bigger)
  const { png, put } = canvas(W, H);
  const half = [];
  const set = (x, y, c) => { if (x >= 0 && x < AXIS && y >= 0 && y < H) half.push([x, y, c]); };
  const fill = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) set(x, y, c); };
  const r = rnd(11);
  const tone = [K.warm, K.block, K.block];
  for (let k = 0; k < 3; k++) { // tread k: inset k steps on the sides and the front, flush with the wall at the back
    const x0 = k * STEP, bottom = H - k * STEP;
    fill(x0, 0, AXIS - x0, bottom, tone[k]);
    for (let y = 0; y < bottom; y++) for (let x = x0; x < AXIS; x++) {
      const v = r();
      if (k === 2) set(x, y, v < 0.12 ? K.block : K.light); // the platform: the light stone of the wall panels, sparse wear
      else if (k < 2 && v < 0.07) set(x, y, k === 0 ? K.carve : K.warm);
    }
    if (k > 0) { // the step up: lit nosing on the upper tread, a 2-px riser on the tread below
      fill(x0, 0, 1, bottom, K.light); fill(x0, bottom - 1, AXIS - x0, 1, K.light);
      fill(x0 - 2, 0, 1, bottom + 2, K.shade); fill(x0 - 1, 0, 1, bottom + 1, K.deep);
      fill(x0 - 2, bottom + 1, AXIS - x0 + 2, 1, K.shade); fill(x0 - 1, bottom, AXIS - x0 + 1, 1, K.deep);
    }
  }
  // long slab joints: one across each side tread, one pair on the front treads (symmetric about the axis)
  for (const [x, y0, h] of [[AXIS - 12, H - STEP + 1, STEP - 3], [AXIS - 12, H - 2 * STEP + 1, STEP - 3]]) fill(x, y0, 1, h, K.joint);
  fill(1, 18, STEP - 3, 1, K.joint); fill(STEP + 1, 13, STEP - 3, 1, K.joint);
  // where the lowest tread meets the floor: dark outline, lit lip just inside
  fill(0, 0, 1, H, K.line); fill(0, H - 1, AXIS, 1, K.line); fill(1, 0, 1, H - 1, K.light); fill(1, H - 2, AXIS - 1, 1, K.light);
  // the platform's four corner marks (the only carving on it)
  const tx = 2 * STEP + 2, tb = H - 2 * STEP - 3;
  for (const [x, y] of [[tx, 2], [tx + 1, 2], [tx, 3], [tx, tb], [tx + 1, tb], [tx, tb - 1]]) set(x, y, K.carve);
  fill(0, 0, AXIS, 1, K.line); // meets the wall's base line
  for (const [x, y, c] of half) { put(x, y, c); put(W - 1 - x, y, c); }
  return png;
}

// Boss kit part 4: pillars seen from straight above (20 × 20 authored = 40 on screen). A column reads as ROUND from
// above — a square pillar top read as a carved floor tile (first take) — so: a square plinth in wall stone, and on it
// the round capital, its rim lit on the upper-left and shaded on the lower-right (the kit's lighting direction), a
// carved lotus ring inside. The broken stump: the same plinth, a narrower solid round shaft whose top is a jagged,
// cracked break, a few rubble pixels. Kit wall tones only.
function pillar(broken) {
  const S = 20, C = 9.5;
  const { png, put, rect } = canvas(S, S);
  // plinth: a lit square step in wall stone with a dark outline
  rect(0, 0, S, S, K.line); rect(1, 1, S - 2, S - 2, K.block); rect(1, 1, S - 2, 1, K.light); rect(1, 1, 1, S - 2, K.light);
  rect(1, S - 2, S - 2, 1, K.shade); rect(S - 2, 1, 1, S - 2, K.shade);
  const disc = (R, body, rough = 0) => {
    const r = rnd(5);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = x - C, dy = y - C, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const edge = R + rough * (Math.sin(a * 5) * 0.6 + Math.sin(a * 3 + 1) * 0.4);
      if (d > edge) continue;
      if (d > edge - 1) put(x, y, K.line); // outline
      else if (d > edge - 2) put(x, y, dx + dy < -1 ? K.light : dx + dy > 1 ? K.shade : K.block); // rim: lit upper-left, shaded lower-right
      else put(x, y, rough && r() < 0.22 ? K.block : body);
    }
  };
  if (!broken) {
    disc(8.6, K.block); // the round capital
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { // carved lotus ring + a lit bud at the centre
      const d = Math.hypot(x - C, y - C);
      if (d > 3.6 && d < 4.6) put(x, y, K.carve);
      else if (d < 1.5) put(x, y, K.light);
    }
  } else {
    disc(6.4, K.light, 1); // the broken shaft: narrower; a fresh break is LIGHTER stone (a darker one read as a hole)
    for (const [x, y] of [[7, 8], [8, 9], [9, 9], [10, 10], [11, 11], [11, 8], [12, 7]]) put(x, y, K.line); // crack across the break
    for (const [x, y] of [[8, 10], [10, 11], [12, 10]]) put(x, y, K.shade); // the crack's shaded lower lip
    for (const [x, y, c] of [[3, 15, K.warm], [4, 16, K.line], [16, 4, K.warm], [15, 3, K.shade], [16, 15, K.warm], [3, 3, K.carve]]) put(x, y, c); // rubble on the plinth
  }
  return png;
}

// Boss kit part 5: a brazier seen from above (16 × 16 authored = 32 on screen): a small stone plinth like the
// pillars', a round bowl with a rim in the content kit's muted bronze (lit upper-left, shaded lower-right, never
// gold), dark coals inside and four faded-red embers — the only warm light in the room, no glow halo.
const B = { dark: '#4f4326', mid: '#6b5a30', light: '#8a7a44' }; // dark bronze / worn metal (art/CONTENT-KIT.md)
// Animated (owner, 2026-09-29): four frames of a slow fire loop — the embers shift and pulse between faded red and
// the dimmer ember tone, a tiny flame tongue flickers up from the coals, its tip touching the room's lightest stone
// tone at most (never gold / white), still no glow halo. Frame 0 is `boss_brazier_01`, frames 1–3 `_f1` … `_f3`.
const FIRE = [ // per frame: [ember pixels (red), dim embers (warm), flame tongue (red, from the coals up), flame tip (lightest)]
  [[[7, 6], [8, 8], [6, 8], [9, 7]], [[7, 8], [8, 6]], [[7, 7], [7, 6]], []],
  [[[8, 6], [7, 8], [9, 8], [6, 7]], [[8, 7], [6, 9]], [[8, 7], [8, 6], [8, 5]], [[8, 5]]],
  [[[7, 7], [9, 6], [6, 8], [8, 9]], [[7, 6], [9, 8]], [[7, 7], [7, 6]], [[7, 5]]],
  [[[8, 7], [6, 6], [9, 8], [7, 9]], [[6, 8], [8, 6]], [[8, 7], [8, 6], [7, 5]], []],
];
function brazier(frame = 0) {
  const S = 16, C = 7.5;
  const { png, put, rect } = canvas(S, S);
  rect(0, 0, S, S, K.line); rect(1, 1, S - 2, S - 2, K.block); rect(1, 1, S - 2, 1, K.light); rect(1, 1, 1, S - 2, K.light);
  rect(1, S - 2, S - 2, 1, K.shade); rect(S - 2, 1, 1, S - 2, K.shade);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - C, dy = y - C, d = Math.hypot(dx, dy);
    if (d > 6.4) continue;
    if (d > 5.5) put(x, y, K.line); // outline
    else if (d > 4.2) put(x, y, dx + dy < -1 ? B.light : dx + dy > 1.5 ? B.dark : B.mid); // bronze rim
    else put(x, y, d > 3.4 ? K.line : (x + y) % 3 ? K.shadow : K.joint); // coals in the bowl
  }
  const [embers, dim, tongue, tip] = FIRE[frame % FIRE.length];
  for (const [x, y] of dim) put(x, y, K.warm);
  for (const [x, y] of embers) put(x, y, K.red);
  for (const [x, y] of tongue) put(x, y, K.red);
  for (const [x, y] of tip) put(x, y, K.light);
  return png;
}

/**
 * Sun-disk glow (owner, 2026-09-29: "make the red orb in the wall a glowing animation"): an overlay over the back
 * wall's disk, levels 1–5 played as a slow ping-pong pulse. Derived from the wall's own pixels so it lines up exactly:
 * the disk's red warms toward one extra ember tone, and a soft halo of semi-transparent ember pixels (1–2 px) swells
 * on the carved stone around it. The only glow in the room; it never reaches the wings' tips or the pilasters.
 */
const GLOW = { ember: '#b8562f', core: '#c8703a' };
const GLOW_BOX = { x: 74, y: 3, w: 20, h: 13 }; // authored px inside boss_wall_top_01 (the disk sits at x 79–88, rows 6–12)
function sunGlow(wall, level) {
  const { x: X0, y: Y0, w: W, h: H } = GLOW_BOX;
  const png = new PNG({ width: W, height: H });
  const red = rgb(K.red).join(), t = level / 5;
  const at = (x, y) => { const o = (y * wall.width + x) * 4; return [wall.data[o], wall.data[o + 1], wall.data[o + 2]].join(); };
  const disk = [];
  for (let y = 0; y < wall.height; y++) for (let x = 0; x < wall.width; x++) if (at(x, y) === red) disk.push([x, y]);
  const onDisk = new Set(disk.map(([x, y]) => `${x},${y}`));
  const mix = (a, b, k) => { const A = rgb(a), Bc = rgb(b); return A.map((v, i) => Math.round(v + (Bc[i] - v) * k)); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = X0 + x, wy = Y0 + y, o = (y * W + x) * 4;
    let c = null, a = 0;
    if (onDisk.has(`${wx},${wy}`)) { c = mix(K.red, GLOW.core, t * 0.85); a = 255; }
    else {
      const d = Math.min(...disk.map(([dx, dy]) => Math.hypot(dx - wx, dy - wy))); // round, not square, distance: a soft round halo
      if (d <= 2.5) { c = rgb(GLOW.ember); a = Math.round(255 * t * (d <= 1.5 ? 0.5 : 0.22)); }
    }
    if (c && a) { png.data[o] = c[0]; png.data[o + 1] = c[1]; png.data[o + 2] = c[2]; png.data[o + 3] = a; }
  }
  return png;
}

// The orb's FLARE when the exit door activates (boss-exit-door; owner 2026-09-30: "a bigger orb flare"): only during the
// reveal, over the normal pulse — the disk at a brighter ember and a wide round halo (≈ 6 px) spilling over the wings
// and the gate's lintel, fading out in steps with a checker dither at its rim so it stays pixel art.
export const FLARE_BOX = { x: 68, y: 0, w: 32, h: 20 };
const FLARE = { peak: '#e0935a', core: '#c8703a', ember: '#b8562f' };
function sunFlare(wall) {
  const { x: X0, y: Y0, w: W, h: H } = FLARE_BOX;
  const png = new PNG({ width: W, height: H });
  const red = rgb(K.red).join();
  const at = (x, y) => { const o = (y * wall.width + x) * 4; return [wall.data[o], wall.data[o + 1], wall.data[o + 2]].join(); };
  const disk = [];
  for (let y = 0; y < wall.height; y++) for (let x = 0; x < wall.width; x++) if (at(x, y) === red) disk.push([x, y]);
  const onDisk = new Set(disk.map(([x, y]) => `${x},${y}`));
  const cx = disk.reduce((n, [x]) => n + x, 0) / disk.length, cy = disk.reduce((n, [, y]) => n + y, 0) / disk.length;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const wx = X0 + x, wy = Y0 + y, o = (y * W + x) * 4;
    let c = null, a = 0;
    if (onDisk.has(`${wx},${wy}`)) { c = Math.hypot(wx - cx, wy - cy) < 2 ? FLARE.peak : FLARE.core; a = 255; }
    else {
      const d = Math.min(...disk.map(([dx, dy]) => Math.hypot(dx - wx, dy - wy)));
      const checker = (wx + wy) % 2 === 0;
      if (d <= 1.5) { c = FLARE.core; a = 190; }
      else if (d <= 3) { c = FLARE.ember; a = 130; }
      else if (d <= 4.5) { c = FLARE.ember; a = 75; }
      else if (d <= 6.2 && checker) { c = FLARE.ember; a = 45; }
    }
    if (c && a) { const v = rgb(c); png.data[o] = v[0]; png.data[o + 1] = v[1]; png.data[o + 2] = v[2]; png.data[o + 3] = a; }
  }
  return png;
}

fs.mkdirSync('art/gen', { recursive: true });
// Boss exit door (ticket boss-exit-door, owner brief 2026-09-30): the hidden exit in the back wall, right under the
// winged sun disk — the disk becomes the crown of a temple gate. An opaque overlay over boss_wall_top_01 (authored
// x 66–101, rows 13–23 = 72 × 22 on screen). SEALED: a carved frame (jambs + lintel) round one stone slab whose block
// joints do NOT run on from the wall courses (the hint: it is a separate stone), a small cartouche with a red eye in
// it (the seal, linked to the orb above). The slab lifts straight up behind the lintel; OPEN: a dark passage with
// a threshold, the slab's lower edge still showing under the lintel. `lift` 0 = sealed … DOOR_LIFT = open, so the
// opening frames are the same drawing.
export const DOOR = { x: 66, y: 13, w: 36, h: 11 }; // 72 × 22 on screen: a gate as wide as half the dais, under the disk
export const DOOR_LIFT = 8; // of 9 slab rows: when open, the slab's lower edge still shows under the lintel
// The passage (boss-exit-door-02, owner: "make the opening behind the door darker so the reveal is obvious"): a deep
// warm near-black far back, a step lighter near the threshold, the lit sill — dark brown, never pure black.
const VOID = { far: '#120c06', mid: '#1a1209', near: '#241a0d', sill: '#3a2a17' };
export const DOOR_LIFT_PX = 2 * DOOR_LIFT; // the slab rises 16 screen px, 1 px per frame (baked at screen size, like the portal)
/** The exit door `lift` SCREEN px open (0 = sealed … DOOR_LIFT_PX = open), drawn at screen size (72 × 22). */
function exitDoor(wall, lift) {
  const { png, put } = canvas(DOOR.w * 2, DOOR.h * 2);
  const P = (x, y, c) => { put(2 * x, 2 * y, c); put(2 * x + 1, 2 * y, c); put(2 * x, 2 * y + 1, c); put(2 * x + 1, 2 * y + 1, c); }; // one authored px
  const at = (x, y) => { const o = ((DOOR.y + y) * wall.width + DOOR.x + x) * 4; return '#' + [0, 1, 2].map((i) => wall.data[o + i].toString(16).padStart(2, '0')).join(''); };
  for (let y = 0; y < DOOR.h; y++) for (let x = 0; x < DOOR.w; x++) P(x, y, at(x, y)); // the wall as it is
  const SX = 3, SW = DOOR.w - 6, ST = 1, SB = 9; // the slab / opening: local x 3–32, rows 1–9 (row 10 = the base line)
  // the opening behind the slab: darkest at the back (top), lighter toward the threshold, a lit sill; the left inner
  // side face in shadow
  for (let y = ST; y <= SB + 1; y++) for (let x = SX; x < SX + SW; x++) P(x, y, y >= SB + 1 ? VOID.sill : y >= SB - 1 ? VOID.near : y >= SB - 3 ? VOID.mid : VOID.far);
  for (let y = ST + 2; y <= SB + 1; y++) P(SX, y, K.shadow);
  const slabH = SB - ST + 1; // 9 authored rows = 18 screen rows
  const cart = (sx, sy) => { // cartouche 6 × 7 in the slab centre (local slab coords), a red eye inside
    const cx = SW / 2 - 3, cy = 1;
    const rx = sx - cx, ry = sy - cy;
    if (rx < 0 || ry < 0 || rx > 5 || ry > 6) return null;
    const edge = (ry === 0 || ry === 6) ? rx >= 1 && rx <= 4 : rx === 0 || rx === 5;
    if (edge) return K.carve;
    if ((ry === 3) && (rx === 2 || rx === 3)) return K.red; // the eye: the seal answers the orb above
    if (ry === 3 && (rx === 1 || rx === 4)) return K.deep;
    if (ry === 5 && rx >= 1 && rx <= 4) return K.deep; // the cartouche's base bar
    return null;
  };
  const slabAt = (sx, sy) => {
    let c = K.block;
    if (sx === 0) c = K.light; // lit left edge
    else if (sx === SW - 1) c = K.shade;
    if (sy === slabH - 1) c = K.shade; // its lower edge
    else if ((sy === 1 || sy === slabH - 3) && sx >= 2 && sx <= SW - 3) c = K.warm; // an inset carved border…
    else if ((sx === 2 || sx === SW - 3) && sy >= 1 && sy <= slabH - 3) c = K.warm;
    return cart(sx, sy) ?? c;
  };
  // the slab, `lift` screen px up: it slides into the wall behind the lintel (clipped at the opening's top)
  const top = 2 * ST, bottom = 2 * SB + 1;
  for (let y = top; y <= bottom; y++) {
    const sr = y - top + lift; // which screen row of the slab shows here
    if (sr >= 2 * slabH) continue; // lifted past: the passage shows
    for (let x = SX; x < SX + SW; x++) { const c = slabAt(x - SX, sr >> 1); put(2 * x, y, c); put(2 * x + 1, y, c); }
  }
  const under = top + 2 * slabH - lift; // a dark shadow line (2 screen px) under the lifted slab's edge
  if (lift > 0) for (let y = under; y < under + 2 && y <= bottom; y++) for (let x = 2 * SX; x < 2 * (SX + SW); x++) put(x, y, K.line);
  // the frame: jambs (outer line, carved inner face) and the lintel line over the opening
  // (3-px jambs: dark outer line, a lit face on the left jamb / a shaded one on the right, a carved inner edge)
  for (let y = 0; y < DOOR.h - 1; y++) {
    P(0, y, K.line); P(1, y, K.light); P(2, y, K.carve);
    P(DOOR.w - 3, y, K.carve); P(DOOR.w - 2, y, K.deep); P(DOOR.w - 1, y, K.line);
  }
  for (let x = 1; x < DOOR.w - 1; x++) P(x, 0, K.carve);
  P(0, 0, K.line); P(DOOR.w - 1, 0, K.line);
  // the base line: under the slab it stays the wall's line; in the open passage it is the sill
  for (let x = 0; x < DOOR.w; x++) if (!(x >= SX && x < SX + SW && lift >= 2 * (slabH - 1))) P(x, DOOR.h - 1, K.line);
  return png;
}

fs.writeFileSync('art/gen/boss_wall_top_01.png', PNG.sync.write(backWall()));
fs.writeFileSync('art/gen/boss_corner_tl_01.png', PNG.sync.write(corner(true)));
fs.writeFileSync('art/gen/boss_corner_tr_01.png', PNG.sync.write(corner(false)));
fs.writeFileSync('art/gen/boss_path_01.png', PNG.sync.write(path()));
fs.writeFileSync('art/gen/boss_dais_01.png', PNG.sync.write(dais()));
fs.writeFileSync('art/gen/boss_pillar_01.png', PNG.sync.write(pillar(false)));
fs.writeFileSync('art/gen/boss_pillar_broken_01.png', PNG.sync.write(pillar(true)));
fs.writeFileSync('art/gen/boss_brazier_01.png', PNG.sync.write(brazier(0)));
for (const f of [1, 2, 3]) fs.writeFileSync(`art/gen/boss_brazier_01_f${f}.png`, PNG.sync.write(brazier(f)));
const wallPng = backWall();
for (let l = 1; l <= 5; l++) fs.writeFileSync(`art/gen/boss_sunglow_01_f${l}.png`, PNG.sync.write(sunGlow(wallPng, l)));
fs.writeFileSync('art/gen/boss_door_01_sealed.png', PNG.sync.write(exitDoor(wallPng, 0)));
fs.writeFileSync('art/gen/boss_door_01_open.png', PNG.sync.write(exitDoor(wallPng, DOOR_LIFT_PX)));
fs.writeFileSync('art/gen/boss_sunglow_01_flare.png', PNG.sync.write(sunFlare(wallPng)));
for (let l = 1; l < DOOR_LIFT_PX; l++) fs.writeFileSync(`art/gen/boss_door_01_s${String(l).padStart(2, '0')}.png`, PNG.sync.write(exitDoor(wallPng, l))); // the opening, 1 screen px per frame: sealed, s01 … s15, open
console.log('wrote boss_wall_top_01 (168×24), boss_corner_tl_01 / _tr_01 (8×24), boss_path_01 (24×152), boss_dais_01 (80×40), boss_pillar_01 / _broken_01 (20×20), boss_brazier_01 + _f1…_f3 (16×16, fire loop), boss_sunglow_01_f1…_f5 (20×13, disk pulse)');
