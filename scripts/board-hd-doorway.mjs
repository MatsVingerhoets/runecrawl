// Doorway kit, west side, round 2 (doorway-west-01, owner 2026-10-13: v1 "reads like a box attached to the wall … too
// bulky"; new goal "a cleaner west doorway entity that feels like a natural architectural part of the room", two
// variants: FLUSH and SHALLOW RECESSED). Both are ONE compact piece 16 × 64 inside the wall strip's own footprint — room
// (0, 52) — so the corridor's end block, the wall courses above / below and the floor are untouched:
//   • two small dressed JAMB stones (16 × 10) directly above and below the 44-px opening, ending the wall's courses
//     cleanly at the opening (1-px mortar joints, lit top / left, shaded right / bottom, the wall's base line continued)
//   • the opening = the untouched floor strip of door_left_01
//   • a thin SILL at the room face (3 px, one tone below the wall top) instead of the dark 2-px line
// doorway_left_01 (flush): jambs flush with the wall face, sill across the opening only.
// doorway_left_02 (shallow recess): the wall face steps back 3 px for the doorway's whole height — jambs set back behind
// their own base line, the sill runs from jamb to jamb across the notch, and the top jamb throws 1 px of shadow.
// Everything at 1× from the board's own tones; jamb fills are untouched crops of wall-stone blocks (hd_wall_stone_a).
// Usage: node scripts/board-hd-doorway.mjs → art/gen/doorway_left_01.png, art/gen/doorway_left_02.png (16 × 64)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const read = (f) => PNG.sync.read(fs.readFileSync(f));
const stone = read('art/gen/candidates/hd_wall_stone_a.png');
const doorLeft = read('art/gen/door_left_01.png'); // 16 × 48: rows 2–45 × cols 0–13 = the opening's floor
const big = read('art/gen/candidates/hd_floor_big_b.png'); // the floor take the strips are cut from (board-hd-passages: H_STRIP x 70, y 20; door_left = strip x 64–79)
const stripPx = (c, r) => get(big, 70 + 64 + c, 20 + r); // door_left pixel (c, r) and the rows above / below it

const W = 16, H = 64, JAMB = 10, PASS = 44;
const MORTAR = '2c2016', LIT = '966b49', SHADE_R = '634630', SHADE_B = '593f2b';
const SILL = ['77553a', '6d4e35', '593f2b']; // lit edge, flat top, shaded edge — a step below the wall top, above the floor
const hex = (s) => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
const get = (png, x, y) => { const o = (y * png.width + x) * 4; return [png.data[o], png.data[o + 1], png.data[o + 2]]; };
const isMortar = (x, y) => get(stone, x, y).join(',') === hex(MORTAR).join(',');

/** The widest run of columns with no mortar pixel in rows y0..y1 (exclusive) — a block's clean interior. */
function cleanSpan(y0, y1) {
  let best = { x: 0, w: 0 }, start = 0;
  for (let x = 0; x <= stone.width; x++) {
    let clean = x < stone.width;
    for (let y = y0; clean && y < y1; y++) if (isMortar(x, y)) clean = false;
    if (!clean) { if (x - start > best.w) best = { x: start, w: x - start }; start = x + 1; }
  }
  return best;
}

function build(name, setback) {
  const out = new PNG({ width: W, height: H });
  const put = (x, y, c) => { const o = (y * W + x) * 4; const [r, g, b] = typeof c === 'string' ? hex(c) : c; out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255; };
  const JW = W - setback; // the jamb's width: flush = the wall's 16, recessed = 13 (the face steps back)

  // --- a jamb stone (JW × JAMB) at local y0; `lit` = which passage-facing edge catches the light
  const jamb = (y0, course, passageSide) => {
    const span = cleanSpan(course, course + JAMB - 4);
    const fx = span.x + ((span.w - (JW - 4)) >> 1); // the fill centred in the block
    for (let y = 0; y < JAMB; y++) for (let x = 0; x < JW; x++) {
      const outlineY = y === 0 || y === JAMB - 1, outlineX = x === 0 || x === JW - 1; // mortar joints + the base line on the room side
      if (outlineY || outlineX) put(x, y0 + y, MORTAR);
      else if (x === 1 || (passageSide === 'bottom' ? y === JAMB - 2 : y === 1)) put(x, y0 + y, y === JAMB - 2 && passageSide === 'bottom' ? SHADE_B : LIT); // lit top / left
      else if (x === JW - 2) put(x, y0 + y, SHADE_R);
      else if (y === JAMB - 2) put(x, y0 + y, SHADE_B);
      else if (y === 1) put(x, y0 + y, LIT);
      else put(x, y0 + y, get(stone, fx + x - 2, course + y - 2));
    }
  };
  // top jamb: lit top, shaded bottom (faces the opening); bottom jamb: its opening-facing top edge is lit
  jamb(0, 17, 'top');
  jamb(H - JAMB, 97, 'top');

  // --- the opening: the floor strip exactly as before (door_left_01 rows 2–45, cols 0–12)
  for (let r = 0; r < PASS; r++) for (let c = 0; c < W - 3; c++) put(c, JAMB + r, get(doorLeft, c, 2 + r));

  if (setback) {
    // the notch beside the set-back jambs is floor again (the strip's rows above / below the opening), with the wall
    // above throwing 1 px of shadow into the top of the notch
    for (let y = 0; y < JAMB; y++) for (let x = JW; x < W - 3; x++) put(x, y, stripPx(x, y - JAMB + 2));
    for (let y = H - JAMB; y < H; y++) for (let x = JW; x < W - 3; x++) put(x, y, stripPx(x, y - JAMB + 2));
    for (let x = JW; x < W - 3; x++) put(x, 0, darker(stripPx(x, -JAMB + 2), 0.7));
    // the top jamb's shadow on the opening floor (shallow: one row)
    for (let x = 0; x < W - 3; x++) put(x, JAMB, darker(get(doorLeft, x, 2), 0.78));
  }

  // --- the sill at the room face: across the opening (flush) or from jamb to jamb across the notch (recessed)
  const [sy0, sy1] = setback ? [1, H - 1] : [JAMB, H - JAMB];
  for (let y = sy0; y < sy1; y++) for (let i = 0; i < 3; i++) put(W - 3 + i, y, SILL[i]);
  if (setback) { put(W - 3, 0, MORTAR); put(W - 2, 0, MORTAR); put(W - 1, 0, MORTAR); put(W - 3, H - 1, MORTAR); put(W - 2, H - 1, MORTAR); put(W - 1, H - 1, MORTAR); }
  for (const [x, y] of [[W - 2, JAMB + 11], [W - 2, JAMB + 29], [W - 3, JAMB + 30]]) put(x, y, SHADE_B); // a few worn pixels

  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log(name, W, H, setback ? '(recessed 3 px)' : '(flush)');
}

// floor tones for shadows: the nearest of the strip's own colours that is darker than the target
const tones = new Set();
for (let r = 0; r < 48; r++) for (let c = 0; c < 16; c++) tones.add(stripPx(c, r - 2).join(','));
const T = [...tones].map((s) => s.split(',').map(Number));
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function darker(c, f) {
  const t = c.map((v) => v * f), tl = lum(t);
  let best = null, bd = Infinity;
  for (const p of T) { if (lum(p) > tl + 1) continue; const d = (p[0] - t[0]) ** 2 + (p[1] - t[1]) ** 2 + (p[2] - t[2]) ** 2; if (d < bd) { bd = d; best = p; } }
  return best ?? t.map(Math.round);
}

build('doorway_left_01', 0);
build('doorway_left_02', 3);
