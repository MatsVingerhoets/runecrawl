// Doorway kit, west side, round 3 (doorway-west-01, owner 2026-10-13). Brief: a compact sandstone side doorway in the
// west wall — mostly flush, a clear UPPER and LOWER JAMB framing the opening vertically, between them a distinct
// DOORWAY SOCKET where a gate can later be placed, only subtle depth / shadow, a clean room → doorway → corridor
// transition; not a box, not a chamber, not a hero doorway, and not a thin strip or wall-edge tweak (round 2).
// ONE piece 16 × 80 at room (0, 44), inside the west wall strip's own footprint (the corridor's end block, the wall
// courses and the floor are untouched):
//   • JAMBS: a dressed stone 16 × 16 at y 44–60 and y 108–124 — the height of the corridor's wall band, so the band's end
//     block, the jamb and the wall read as one line; 1-px mortar joints, lit top / left, shaded right / bottom, the
//     wall's base line on the room side; fill = an untouched crop of a wall-stone block. Between each jamb and the
//     opening a 2-px dark GROOVE (y 60–62, 106–108: the gate's track, where the strip's jamb lines were).
//   • SOCKET: the 44-px opening between the grooves, its floor the untouched strip (door_left_01) taken one step DOWN in
//     the floor's own tones (it lies in the wall's shadow), the top jamb's 2-px shadow at the top, a 1-px shaded lip on
//     the corridor side, and a 3-px SILL (lit stone) at the room face — the threshold.
// Usage: node scripts/board-hd-doorway.mjs → art/gen/doorway_left_01.png (16 × 80)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const read = (f) => PNG.sync.read(fs.readFileSync(f));
const stone = read('art/gen/candidates/hd_wall_stone_a.png');
const doorLeft = read('art/gen/door_left_01.png'); // 16 × 48: rows 2–45 × cols 0–13 = the opening's floor
const corridor = read('art/gen/corridor_horizontal_01.png'); // the strip's floor rows 18–61 (for the floor tones)

const W = 16, H = 80, JAMB = 16, GROOVE = 2, PASS = 44, SILL_W = 3;
const MORTAR = '2c2016', LIT = '966b49', SHADE_R = '634630', SHADE_B = '593f2b', GROOVE_IN = '3d2c1e';
const SILL = ['77553a', '6d4e35', '593f2b']; // lit edge, flat top, shaded edge: a step below the wall top, above the floor
const hex = (s) => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
const get = (png, x, y) => { const o = (y * png.width + x) * 4; return [png.data[o], png.data[o + 1], png.data[o + 2]]; };
const out = new PNG({ width: W, height: H });
const put = (x, y, c) => { const o = (y * W + x) * 4; const [r, g, b] = typeof c === 'string' ? hex(c) : c; out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255; };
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

// --- the floor's own tones, for the socket and the shadows: the nearest strip colour that is darker than the target
const tones = new Set();
for (let r = 2; r < 46; r++) for (let c = 0; c < 14; c++) tones.add(get(doorLeft, c, r).join(','));
for (let y = 18; y < 62; y++) for (let x = 0; x < 48; x++) tones.add(get(corridor, x, y).join(','));
const T = [...tones].map((s) => s.split(',').map(Number));
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function darker(c, f) {
  const t = c.map((v) => v * f), tl = lum(t);
  let best = null, bd = Infinity;
  for (const p of T) { if (lum(p) > tl + 1) continue; const d = (p[0] - t[0]) ** 2 + (p[1] - t[1]) ** 2 + (p[2] - t[2]) ** 2; if (d < bd) { bd = d; best = p; } }
  return best ?? t.map(Math.round);
}

// --- the jambs: a dressed block each (16 × 16, no groove inside — the grooves sit between jamb and opening)
function jamb(y0, course, opening) { // opening: 'below' (top jamb) | 'above' (bottom jamb)
  const span = cleanSpan(course, course + JAMB - 4);
  const fx = span.x + Math.max(0, (span.w - (W - 4)) >> 1);
  for (let y = 0; y < JAMB; y++) for (let x = 0; x < W; x++) {
    const py = y0 + y;
    if (y === 0 || y === JAMB - 1 || x === 0 || x === W - 1) put(x, py, MORTAR); // joints with the course beyond + the groove, the base line on the room side
    else if (x === 1 || (opening === 'below' && y === 1) || (opening === 'above' && y === 1)) put(x, py, LIT); // lit left / top (the bottom jamb's top edge faces the light too)
    else if (x === W - 2) put(x, py, SHADE_R);
    else if (y === JAMB - 2) put(x, py, SHADE_B);
    else put(x, py, get(stone, fx + x - 2, course + y - 2));
  }
}
jamb(0, 17, 'below'); // stone course rows 17–30
jamb(H - JAMB, 97, 'above'); // rows 97–110
// --- the grooves: 2 px between each jamb and the opening (the gate's track; the old strip's jamb lines)
for (const y0 of [JAMB, H - JAMB - GROOVE]) for (let x = 0; x < W; x++) { put(x, y0, y0 === JAMB ? GROOVE_IN : MORTAR); put(x, y0 + 1, y0 === JAMB ? MORTAR : GROOVE_IN); }
// the groove's room-side end closes on the base line
for (const y of [JAMB, JAMB + 1, H - JAMB - 2, H - JAMB - 1]) put(W - 1, y, MORTAR);

// --- the socket: the opening's floor one step down, lip on the corridor side, the top jamb's shadow, the sill at the room face
for (let r = 0; r < PASS; r++) for (let c = 0; c < W - SILL_W; c++) {
  const src = get(doorLeft, c, 2 + r);
  const f = r < 2 ? 0.66 : r < 3 ? 0.8 : 0.9; // 2-px shadow under the top jamb, then the socket floor a step down
  put(c, JAMB + GROOVE + r, c === 0 ? darker(src, 0.72) : darker(src, f));
}
for (let r = 0; r < PASS; r++) for (let i = 0; i < SILL_W; i++) put(W - SILL_W + i, JAMB + GROOVE + r, r < 2 && i < SILL_W - 1 ? SHADE_B : SILL[i]);
for (const [x, y] of [[W - 2, JAMB + 15], [W - 2, JAMB + 33], [W - 3, JAMB + 34]]) put(x, y, SHADE_B); // worn sill pixels

fs.writeFileSync('art/gen/doorway_left_01.png', PNG.sync.write(out));
console.log('doorway_left_01', W, H);
