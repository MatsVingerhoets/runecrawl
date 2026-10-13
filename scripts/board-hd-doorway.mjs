// Doorway system, east + west (doorway-west-01 round 4, owner 2026-10-13): "side doorway housings and barred door
// leaves … one coherent system": compact HOUSINGS built into the wall above and below the opening, and two barred LEAVES
// that meet in the doorway when closed and sit stowed in the housings' pockets when open (no swinging leaf, nothing in
// the room). Closed is shown on the west, open on the east. Basic pixel geometry from the board's own tones, no RD.
//
// doorway_left_01 / doorway_right_01 — 16 × 96 at room (0, 36) / (144, 36), inside the wall strip's own footprint:
//   • HOUSING 16 × 24 above and below the opening: a stone frame (1-px mortar joint, lit top row, the wall's lit column on
//     the corridor side and shaded column + base line on the room side) around a dark POCKET 12 × 22 open towards the
//     doorway — the slot a leaf parks in — ending in a 2-px GROOVE across the wall (the leaf's track).
//   • The opening: the 44-px door strip one step down in its own tones, a 2-px shadow under the upper groove, a 1-px lip
//     on the corridor side, a 3-px SILL at the room face.
// gate_closed_01 / gate_open_01 — 12 × 96 overlays on the doorway's middle (room x 2 / 146): two barred iron leaves
//   12 × 22 (1-px frame, three bars, a 3-px rail on the meeting edge) — CLOSED: meeting in the opening with a dark seam,
//   pockets empty; OPEN: parked in the pockets, rails at the groove mouths, opening clear.
// Usage: node scripts/board-hd-doorway.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const read = (f) => PNG.sync.read(fs.readFileSync(f));
const stone = read('art/gen/candidates/hd_wall_stone_a.png');
const strips = { left: read('art/gen/door_left_01.png'), right: read('art/gen/door_right_01.png') }; // 16 × 48; rows 2–45 = the opening's floor
const corridor = read('art/gen/corridor_horizontal_01.png');

const W = 16, HOUSING = 24, GROOVE = 2, PASS = 44, H = 2 * HOUSING + 2 * GROOVE + PASS, SILL_W = 3, POCKET_X = 2, POCKET_W = 12;
const MORTAR = '2c2016', LIT = '966b49', SHADE_R = '634630', SHADE_B = '593f2b', GROOVE_IN = '3d2c1e';
const SILL = ['77553a', '6d4e35', '593f2b']; // lit edge, flat top, shaded edge (room face outwards)
const hex = (s) => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
const get = (png, x, y) => { const o = (y * png.width + x) * 4; return [png.data[o], png.data[o + 1], png.data[o + 2]]; };
const isMortar = (x, y) => get(stone, x, y).join(',') === hex(MORTAR).join(',');
const blank = (w, h) => new PNG({ width: w, height: h });
const putter = (png) => (x, y, c) => { if (x < 0 || y < 0 || x >= png.width || y >= png.height) return; const o = (y * png.width + x) * 4; const [r, g, b] = typeof c === 'string' ? hex(c) : c; png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
const save = (name, png) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };

function cleanSpan(y0, y1) { // widest mortar-free column run in rows y0..y1: a block's clean interior
  let best = { x: 0, w: 0 }, start = 0;
  for (let x = 0; x <= stone.width; x++) {
    let clean = x < stone.width;
    for (let y = y0; clean && y < y1; y++) if (isMortar(x, y)) clean = false;
    if (!clean) { if (x - start > best.w) best = { x: start, w: x - start }; start = x + 1; }
  }
  return best;
}
// the floor's own tones, for the socket, the pockets and the shadows
const tones = new Set();
for (const s of Object.values(strips)) for (let r = 2; r < 46; r++) for (let c = 0; c < 16; c++) tones.add(get(s, c, r).join(','));
for (let y = 18; y < 62; y++) for (let x = 0; x < 48; x++) tones.add(get(corridor, x, y).join(','));
const T = [...tones].map((s) => s.split(',').map(Number)).filter((p) => p.join(',') !== hex('2c1f10').join(','));
const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function darker(c, f) {
  const t = c.map((v) => v * f), tl = lum(t);
  let best = null, bd = Infinity;
  for (const p of T) { if (lum(p) > tl + 1) continue; const d = (p[0] - t[0]) ** 2 + (p[1] - t[1]) ** 2 + (p[2] - t[2]) ** 2; if (d < bd) { bd = d; best = p; } }
  return best ?? t.map(Math.round);
}

/** One doorway piece. side 'left' = west wall (room face at x 15), 'right' = east wall (room face at x 0). */
function doorway(side) {
  const out = blank(W, H), put = putter(out);
  const roomX = side === 'left' ? W - 1 : 0, outerX = side === 'left' ? 0 : W - 1; // the base line / the joint with the corridor block
  const lx = side === 'left' ? 1 : W - 2, sx = side === 'left' ? W - 2 : 1; // lit column (away from the room), shaded column (towards it)
  const strip = strips[side], floorCol = (c) => (side === 'left' ? c : c + 2); // door_left floor = cols 0–13, door_right = cols 2–15
  const housing = (y0, course, open) => { // open: 'bottom' (upper housing) | 'top' (lower housing) — the pocket's open end
    const span = cleanSpan(course, course + 14), fx = span.x + Math.max(0, (span.w - (W - 4)) >> 1);
    for (let y = 0; y < HOUSING; y++) for (let x = 0; x < W; x++) {
      const py = y0 + y, ly = open === 'bottom' ? y : HOUSING - 1 - y; // ly 0 = the closed end
      const inPocket = x >= POCKET_X && x < POCKET_X + POCKET_W && ly >= 2;
      if (inPocket) { // the pocket: the opening's floor pushed into the dark, deepest at the closed end
        const src = get(strip, floorCol(x), 2 + (open === 'bottom' ? ly - 2 : PASS - 1 - (ly - 2))); // the floor texture, continued into the slot
        put(x, py, darker(src, ly < 4 ? 0.6 : ly < 6 ? 0.68 : 0.76)); // a shaded recess, not a pit
        continue;
      }
      if (ly === 0 || x === roomX || x === outerX) put(x, py, MORTAR);
      else if (ly === 1 || x === lx) put(x, py, open === 'bottom' ? LIT : x === lx ? LIT : SHADE_B);
      else if (x === sx) put(x, py, SHADE_R);
      else put(x, py, get(stone, fx + x - 2, course + (y % 14)));
    }
    // the pocket's side walls: lit on the corridor side, dark on the room side (a slot cut into the stone)
    for (let y = 2; y < HOUSING; y++) { const py = y0 + (open === 'bottom' ? y : HOUSING - 1 - y); put(side === 'left' ? POCKET_X : POCKET_X + POCKET_W - 1, py, GROOVE_IN); }
  };
  housing(0, 17, 'bottom'); // stone course rows 17–30
  housing(H - HOUSING, 97, 'top'); // rows 97–110
  // grooves between housing and opening: the leaf's track, across the wall
  for (const y0 of [HOUSING, H - HOUSING - GROOVE]) for (let x = 0; x < W; x++) { put(x, y0, y0 === HOUSING ? GROOVE_IN : MORTAR); put(x, y0 + 1, y0 === HOUSING ? MORTAR : GROOVE_IN); put(roomX, y0, MORTAR); put(roomX, y0 + 1, MORTAR); }
  // the opening: the floor one step down (2-px shadow under the upper groove), lip on the corridor side, sill at the room face
  const y0 = HOUSING + GROOVE;
  for (let r = 0; r < PASS; r++) for (let c = 0; c < W - SILL_W; c++) {
    const src = get(strip, floorCol(c), 2 + r);
    const f = r < 2 ? 0.66 : r < 3 ? 0.8 : 0.9;
    const x = side === 'left' ? c : SILL_W + c;
    put(x, y0 + r, c === 0 ? darker(src, 0.72) : darker(src, f));
  }
  for (let r = 0; r < PASS; r++) for (let i = 0; i < SILL_W; i++) {
    const x = side === 'left' ? W - SILL_W + i : SILL_W - 1 - i;
    put(x, y0 + r, r < 2 && i < SILL_W - 1 ? SHADE_B : SILL[i]);
  }
  for (const r of [15, 33, 34]) put(side === 'left' ? W - 2 - (r === 34 ? 1 : 0) : 1 + (r === 34 ? 1 : 0), y0 + r, SHADE_B); // worn sill pixels
  save(`doorway_${side}_01`, out);
}
doorway('left');
doorway('right');

// --- the leaves: dark iron, one highlight, light from the top-left; bars run along the opening
const IRON = { out: '141416', dark: '26262c', mid: '3a3a42', lit: '5c5c66' };
const GW = POCKET_W, LEAF = PASS / 2; // 12 × 22
function leaf(put, y0, meeting) { // meeting: 'below' = the rail is on the leaf's bottom edge (upper leaf), 'above' = on its top edge
  for (let y = 0; y < LEAF; y++) for (let x = 0; x < GW; x++) {
    const py = y0 + y;
    const railRow = meeting === 'below' ? y >= LEAF - 3 : y < 3;
    if (railRow) { const k = meeting === 'below' ? y - (LEAF - 3) : 2 - y; put(x, py, k === 0 ? IRON.lit : k === 1 ? IRON.mid : IRON.dark); continue; } // lit → dark towards the seam
    const frame = x === 0 || x === GW - 1 || y === 0 || y === LEAF - 1;
    if (frame) { put(x, py, x === 0 || y === 0 ? IRON.mid : IRON.out); continue; }
    if (x === 2 || x === 5 || x === 8) put(x, py, IRON.lit); // three bars: lit column + dark column; the gaps stay transparent
    else if (x === 3 || x === 6 || x === 9) put(x, py, IRON.dark);
  }
}
const gate = (name, tops) => {
  const out = blank(GW, H), put = putter(out);
  leaf(put, tops[0], 'below');
  leaf(put, tops[1], 'above');
  save(name, out);
};
gate('gate_closed_01', [HOUSING + GROOVE, HOUSING + GROOVE + LEAF]); // in the opening, rails meeting at its middle
gate('gate_open_01', [2, H - 2 - LEAF]); // parked in the pockets, the rails at the groove mouths
