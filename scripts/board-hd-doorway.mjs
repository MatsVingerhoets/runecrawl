// Doorway kit, west side (doorway-west-01, owner 2026-10-13: "a permanent, purpose-built architectural doorway", no gates,
// no metal, no ornament, the kit's own stone and density). ONE piece replaces the floor strip `door_left_01` + the
// corridor's end block on the west wall: two monolithic JAMB stones (36 × 18, the corridor band's full thickness) that run
// from the corridor's end through the room wall and stand 4 px proud of the wall face into the room, a dressed THRESHOLD
// (two 8 × 22 sill stones) at the room face between them, and the 2-px shadow the top jamb throws into the reveal. The 44-px passage
// floor is the untouched strip crop of door_left_01 / corridor_horizontal_01, so the passage stays one continuous floor.
// Everything is drawn at 1× from the board's own tones: jamb fill = an untouched crop of a wide block of the wall-stone
// texture (art/gen/candidates/hd_wall_stone_a.png); edges use the kit's conventions (966b49 lit top / left, 593f2b /
// 634630 shaded right / bottom, 2c2016 mortar + base line where stone meets floor); the shadow snaps to the floor's own
// darker tones. Geometry (room coordinates): piece at (−16, 44), 36 × 80 → top jamb y 44–62, passage y 62–106,
// bottom jamb y 106–124; x −16..0 corridor end, 0..16 room wall, 16..20 proud; threshold x 12–20.
// Usage: node scripts/board-hd-doorway.mjs → art/gen/doorway_left_01.png (36 × 80)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const read = (f) => PNG.sync.read(fs.readFileSync(f));
const stone = read('art/gen/candidates/hd_wall_stone_a.png');
const doorLeft = read('art/gen/door_left_01.png'); // 16 × 48: rows 2–45 × cols 0–13 = the passage floor
const corridor = read('art/gen/corridor_horizontal_01.png'); // 48 × 80: the strip's floor rows 18–61

const W = 36, H = 80, JAMB = 18, PASS = 44, THRESH = 8;
const WALL_X = 16; // local x of the room wall's outer face (room x 0)
const FACE_X = W - THRESH; // local x where the threshold starts (room x 14)
const out = new PNG({ width: W, height: H });
const hex = (s) => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
const put = (x, y, c) => { const o = (y * W + x) * 4; const [r, g, b] = typeof c === 'string' ? hex(c) : c; out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255; };
const get = (png, x, y) => { const o = (y * png.width + x) * 4; return [png.data[o], png.data[o + 1], png.data[o + 2]]; };

// --- the two jambs: a monolithic dressed block each. Fill = an untouched crop of one wide block of the stone texture (a
// course's widest mortar-free span, 32 × 14 inside the block, so no joint runs through a jamb); each jamb takes a
// different course so the two blocks carry different chips.
const MORTAR = '2c2016', LIT = '966b49', SHADE_R = '634630', SHADE_B = '593f2b';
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
function jamb(y0, course) {
  const span = cleanSpan(course, course + JAMB - 4); // the 14 fill rows
  if (span.w < W - 4) throw new Error(`course ${course}: widest clean block is ${span.w} px, need ${W - 4}`);
  const fillX0 = span.x + ((span.w - (W - 4)) >> 1); // centred in the block
  for (let y = 0; y < JAMB; y++) for (let x = 0; x < W; x++) {
    const py = y0 + y;
    if (y === 0 || y === JAMB - 1 || x === 0 || x === W - 1) put(x, py, MORTAR); // outline: mortar against the wall courses, base line against the floor
    else if (y === 1 || x === 1) put(x, py, LIT); // lit top / left edge
    else if (x === W - 2) put(x, py, SHADE_R); // shaded right end (the proud face towards the room)
    else if (y === JAMB - 2) put(x, py, SHADE_B); // shaded bottom edge
    else put(x, py, get(stone, fillX0 + x - 2, course + y - 2));
  }
  console.log(`jamb at y ${y0}: stone rows ${course}–${course + JAMB - 5}, cols ${fillX0}–${fillX0 + W - 5}`);
}
jamb(0, 17); // second course (rows 17–30)
jamb(H - JAMB, 97); // the course at rows 97–110
// the bottom jamb faces the passage with its top edge, which catches the light (the top jamb's bottom edge is shaded)
for (let x = 1; x < W - 1; x++) put(x, H - JAMB + 1, x === W - 2 ? SHADE_R : LIT);

// --- the passage floor: the strip as it was (door_left_01 rows 2–45, cols 0–13 → local x 16–29); x 0–15 stays
// transparent (the corridor's own floor shows through) except for the shadow rows below.
for (let r = 0; r < PASS; r++) for (let c = 0; c < FACE_X - WALL_X; c++) put(WALL_X + c, JAMB + r, get(doorLeft, c, 2 + r));

// --- the threshold: two dressed sill stones at the room face (8 × 22 each, a joint between them), a step up from the
// floor — lit left / top, shaded right / bottom, the base line on the room side continuing the jambs' outline. Tones sit
// between the floor and the wall (a slab at ankle height, not a wall top). v2: 8 px wide and lighter (v1's 6-px slab in
// near-floor tones read as a stray line at zoom 1).
const T_LIT = '825c3f', T_FILL = '77553a', T_SHADE = '634630'; // v3: one step below the wall top (v2's 6d4e35 still sank into the floor at zoom 1)
const JOINT = PASS >> 1; // row of the joint between the two stones
for (let r = 0; r < PASS; r++) for (let c = 0; c < THRESH; c++) {
  const x = FACE_X + c, y = JAMB + r;
  const top = r === 0 || r === JOINT + 1, bottom = r === PASS - 1 || r === JOINT - 1;
  put(x, y, c === THRESH - 1 ? MORTAR : r === JOINT ? MORTAR : c === THRESH - 2 || bottom ? T_SHADE : c === 0 || top ? T_LIT : T_FILL);
}
// a few worn pixels so the slabs are stone, not flat bars (inside the fill only)
for (const [c, r] of [[3, 8], [4, 9], [2, 16], [4, 30], [5, 31], [2, 38]]) put(FACE_X + c, JAMB + r, T_SHADE);

// --- the reveal's shadow: the top jamb throws 2 px onto the passage floor (light from the top-left), snapped to the
// floor's own darker tones; over the threshold it is the slab's shaded tones.
const floorTones = new Set();
for (let r = 2; r < 46; r++) for (let c = 0; c < 14; c++) floorTones.add(get(doorLeft, c, r).join(','));
for (let y = 18; y < 62; y++) for (let x = 0; x < 48; x++) floorTones.add(get(corridor, x, y).join(','));
const tones = [...floorTones].map((s) => s.split(',').map(Number));
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const darker = (c, f) => { // the floor tone nearest to c × f, never lighter than that target
  const t = c.map((v) => v * f), tl = lum(t);
  let best = null, bd = Infinity;
  for (const p of tones) { if (lum(p) > tl + 1) continue; const d = (p[0] - t[0]) ** 2 + (p[1] - t[1]) ** 2 + (p[2] - t[2]) ** 2; if (d < bd) { bd = d; best = p; } }
  return best ?? t.map(Math.round);
};
for (const [row, f] of [[0, 0.62], [1, 0.8]]) {
  const y = JAMB + row;
  for (let x = 0; x < FACE_X; x++) {
    const under = x < WALL_X ? get(corridor, 32 + x, 18 + row) : get(doorLeft, x - WALL_X, 2 + row); // what the strip shows there
    put(x, y, darker(under, f));
  }
  for (let c = 0; c < THRESH - 1; c++) put(FACE_X + c, y, row === 0 ? '593f2b' : T_SHADE);
}

fs.writeFileSync('art/gen/doorway_left_01.png', PNG.sync.write(out));
console.log('doorway_left_01', W, H);
