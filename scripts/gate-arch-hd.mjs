// Gate system HD v8 → v9 (board-hd-04; owner brief 2026-10-12 "Gate Visual Rework": one gate system, four directional
// presentations, no image generation, strict geometry, permanent doorway structure + movable iron barrier).
//
// GEOMETRY (client/src/game/roomKit.ts — the numbers here are those constants, not guesses):
//   CELL 160 · WALL 16 (left / right / bottom = wall TOPS seen from above) · WALL_TOP 24 (the top wall = its FRONT FACE) ·
//   DOOR 48 at DOOR_X 56 / DOOR_Y 60 · door pieces carry 2-px jamb lines, so the clear passage is 44 px (= CORRIDOR_FLOOR) ·
//   gate rects: top 64×24 @ (48,0) · bottom 64×24 @ (48,144) (WALL 16 + GATE_DROP 8 into the passage mouth) ·
//   left 16×64 @ (0,52) · right 16×64 @ (144,52). Gates are drawn on the 'door' layer right after their door piece.
// RENDERING AREAS (each piece, in its own pixels):
//   every piece STARTS as the pixels of the wall under its footprint (wall_top_01 cols 32–95 / wall_bottom_01 cols 32–95 /
//   wall_left|right_01 rows 28–91) — outside the opening it is pixel-identical to the wall, so nothing can "overlap" masonry;
//   the FRAME changes only the wall pixels around the opening; the BARRIER is drawn only inside the clear passage
//   (top: x 10–53 rows 6–23 · bottom: x 10–53 rows 6–15 inside the wall + rows 16–23 = the passage mouth, bars only ·
//   sides: rows 10–53, the 8 columns between the rail and the wall's outer edge). Nothing is ever drawn over room floor or over wall caps.
// TWO COMPONENTS:
//   frame(…)   permanent doorway structure — the stone course over the opening (two wall-sized blocks tiled from the wall's own
//              face), the joint lines around the opening, and the bronze header rail bolted into the jambs (rivets over every
//              other bar). Pixel-identical in both states, so an open gate still shows where the gate belongs.
//   barrier(…) the movable iron portcullis — 3-px dark iron bars (lit / body / shadow) at pitch 5 hanging under the rail, the
//              near-black recess behind them, one iron reinforcement bar with rivets, seeded rust. Closed: spans the clear
//              passage. Open: drawn back into the wall — only 2-px bar tips show under the rail; the passage is clear.
// LAYERING / OCCLUSION: barrier first, frame over it — the course, the joints and the rail are masonry / fixed metal in front
//   of the grille, so on the face-on gate the raised grille disappears behind the lintel the way a real portcullis does.
// ORIENTATION: the top gate is seen face-on (bars hang down the face); bottom and side gates sit in a wall top, where the
//   board's convention (owner-approved) is the same grille laid into the wall thickness: rail at the room side, bars toward
//   the outside. Not a blind rotation — the course, the rail seat and the light (top / left lit, shadow lines on the
//   screen-bottom / screen-right side) stay consistent in every orientation.
// Usage: node scripts/gate-arch-hd.mjs → art/gen/gate_{top,bottom,left,right}_{closed,open}_01.png, then npm run art:build
import fs from 'node:fs';
import { PNG } from 'pngjs';

const BAR = 3, PITCH = 5, TIP = 2;
const T = {
  edge: '#2c2016',     // the opening's edge: the wall's outline tone
  joint: '#593f2b',    // block joints inside the course
  recess: '#2c2016',   // the dark behind a closed grille (inside the wall only)
  // iron (dark, weathered) — the bars and the reinforcement
  ironLit: '#6b5f4f', iron: '#463d33', ironDk: '#2a241e', rust: '#5a3a22', rustDk: '#3e2a1a',
  // bronze accents, restrained — rail, rivets, mounting brackets
  rail: '#6a4418', railDk: '#3e2810', rivet: '#896c2a',
};
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (W, H) => {
  const png = new PNG({ width: W, height: H });
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  const clear = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (x >= 0 && y >= 0 && x < W && y < H) png.data[(y * W + x) * 4 + 3] = 0; };
  return { png, put, rect, clear, W, H };
};
const save = (name, { png }) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };
const wallPx = (wall, x, y) => { const i = (y * wall.width + x) * 4; return wall.data[i + 3] ? '#' + [0, 1, 2].map((k) => wall.data[i + k].toString(16).padStart(2, '0')).join('') : null; };

/**
 * Orientation adapter: every drawing call is in "gate space" — u runs ALONG the opening (0 at its first clear pixel), v runs
 * INTO the passage (0 at the room-side edge of the opening, growing outward). `at(u, v)` maps that to piece pixels, `dir` says
 * which screen axis v follows, so the lit side of a bar is always the one facing the light (top / left).
 */
function orientation(side) {
  switch (side) {
    case 'top': return { W: 64, H: 24, wall: 'art/gen/wall_top_01.png', wx: 32, wy: 0, span: 44, depth: 18, at: (u, v) => [10 + u, 23 - v], vert: true, courseRows: [2, 4], edgeRow: 5, drop: 0, seat: 17, dir: -1, shade: -1 }; // face-on: v grows UP the face (0 = the floor line); the rail seats under the lintel at v 17, the bars hang DOWN (dir −1)
    case 'bottom': return { W: 64, H: 24, wall: 'art/gen/wall_bottom_01.png', wx: 32, wy: 0, span: 44, depth: 10, at: (u, v) => [10 + u, 6 + v], vert: true, courseRows: [2, 4], edgeRow: 5, drop: 8, seat: 0, dir: 1, shade: 1 }; // wall top: v grows DOWN; depth 10 = inside the wall (rows 6–15), drop 8 = the passage mouth (rows 16–23, bars only)
    case 'left': return { W: 16, H: 64, wall: 'art/gen/wall_left_01.png', wx: 0, wy: 28, span: 44, depth: 10, at: (u, v) => [9 - v, 10 + u], vert: false, courseCols: [11, 13], edgeCol: 10, drop: 0, seat: 0, dir: 1, shade: -1 }; // v grows LEFT toward the wall's outer edge (screen-right = −v, so the shadow side is shade −1)
    case 'right': return { W: 16, H: 64, wall: 'art/gen/wall_right_01.png', wx: 0, wy: 28, span: 44, depth: 10, at: (u, v) => [6 + v, 10 + u], vert: false, courseCols: [2, 4], edgeCol: 5, drop: 0, seat: 0, dir: 1, shade: 1 }; // v grows RIGHT
  }
}

/** Permanent doorway structure: the stone course over the opening, the edge lines, the bronze header rail bolted into the jambs. Same in both states. */
function frame(c, o, wall) {
  const { put, rect } = c;
  if (o.vert) { // top / bottom pieces: the course is a row band over the opening (x 9–54), tiled from a plain stretch of the wall's own block face
    const [r0, r1] = o.courseRows; const faceX0 = o.wx + 2, faceW = 18;
    for (let y = r0; y <= r1; y++) for (let x = 9; x <= 54; x++) { const h = wallPx(wall, faceX0 + ((x - 10 + 7) % faceW), o.wy + y); if (h) put(x, y, h); }
    rect(9, r0, 1, r1 - r0 + 1, T.joint); rect(54, r0, 1, r1 - r0 + 1, T.joint); rect(31, r0, 1, r1 - r0 + 1, T.joint); // block ends + the middle joint: two wall-sized blocks
    rect(9, o.edgeRow, 46, 1, T.joint); // the joint under the course: the opening starts here
    rect(9, o.edgeRow + 1, 1, o.depth, T.joint); rect(54, o.edgeRow + 1, 1, o.depth, T.joint); // jamb lines down the opening, INSIDE the wall only (never into the passage mouth)
  } else { // side pieces: the course is a column band on the room side, the wall's own face shifted along it; the opening runs rows 10–53
    const [c0, c1] = o.courseCols; const faceY0 = o.wy + 2, faceH = 18;
    for (let x = c0; x <= c1; x++) for (let y = 9; y <= 54; y++) { const h = wallPx(wall, x, faceY0 + ((y - 10 + 7) % faceH)); if (h) put(x, y, h); }
    rect(c0, 9, c1 - c0 + 1, 1, T.joint); rect(c0, 54, c1 - c0 + 1, 1, T.joint); rect(c0, 31, c1 - c0 + 1, 1, T.joint);
    rect(o.edgeCol, 9, 1, 46, T.joint); // the joint beside the course: the opening starts here
    const far = o.edgeCol > 8 ? 0 : 15; const x0 = Math.min(o.edgeCol, far), x1 = Math.max(o.edgeCol, far);
    rect(x0, 9, x1 - x0 + 1, 1, T.joint); rect(x0, 54, x1 - x0 + 1, 1, T.joint); // the stone edges above and below the opening
  }
  // the header rail: 2 px of bronze at the rail seat, spanning the jambs (u −1 … span), rivets over every other bar (owner-approved on the top gate)
  const px = (u, v, col) => { const [x, y] = o.at(u, v); put(x, y, col); };
  for (let u = -1; u <= o.span; u++) { px(u, o.seat, T.rail); px(u, o.seat + o.dir, T.railDk); }
  barPositions(o).forEach((u, i) => { if (i % 2 === 1) px(u + 1, o.seat, T.rivet); });
}

const barPositions = (o) => { const bars = []; for (let u = 1; u + BAR <= o.span; u += PITCH) bars.push(u); return bars; }; // 9 bars across the 44-px clear passage (u 1 … 43)

/** The movable iron barrier. Closed: recess + full bars + one reinforcement, rust. Open: 2-px bar tips under the rail, the passage clear. */
function barrier(c, o, open) {
  const { put } = c;
  const px = (u, v, col) => { const [x, y] = o.at(u, v); put(x, y, col); };
  const v0 = o.seat + o.dir * 2; // the first row of bars, right under the rail
  const bars = barPositions(o);
  const barDepth = open ? TIP : o.depth - 2 + o.drop; // closed: from under the rail to the floor line / the end of the passage mouth; open: tips only
  const wallDepth = o.depth - 2; // the part inside the wall: recess + reinforcement live here (the passage mouth gets bars only)
  if (!open) for (let u = 0; u < o.span; u++) for (let k = 0; k < wallDepth; k++) px(u, v0 + o.dir * k, T.recess); // the dark behind the grille
  for (const u of bars) for (let k = 0; k < barDepth; k++) { const v = v0 + o.dir * k; px(u, v, T.ironLit); px(u + 1, v, T.iron); px(u + 2, v, T.ironDk); } // 3-px bar: lit edge (top / left), body, shadow
  if (!open) {
    const rv = v0 + o.dir * Math.floor(wallDepth / 2); // one iron reinforcement half-way down the part inside the wall, shadow line on the screen-bottom / -right side
    for (let u = 0; u < o.span; u++) { px(u, rv, T.iron); px(u, rv + o.shade, T.ironDk); }
    bars.forEach((u, i) => { if (i % 2 === 0) px(u + 1, rv, T.rivet); });
    for (const u of bars) { // weathering, seeded: rust streaks on the lit edge, a darker spot on the body — no breaks, the bars run whole
      if (rnd() < 0.7) { const k0 = 1 + Math.floor(rnd() * (barDepth - 4)), n = 2 + Math.floor(rnd() * 3); for (let k = k0; k < k0 + n; k++) px(u, v0 + o.dir * k, T.rust); }
      if (rnd() < 0.4) { const k = 1 + Math.floor(rnd() * (barDepth - 2)); px(u + 1, v0 + o.dir * k, T.rustDk); }
    }
  }
}

function gate(side, open) {
  const o = orientation(side); const wall = PNG.sync.read(fs.readFileSync(o.wall));
  const c = canvas(o.W, o.H);
  for (let y = 0; y < o.H; y++) for (let x = 0; x < o.W; x++) { const h = wallPx(wall, o.wx + x, o.wy + y); if (h) c.put(x, y, h); } // 1. the wall under the footprint, untouched
  if (o.vert) c.clear(10, 6, 44, 18); else c.clear(o.edgeCol > 8 ? 0 : 6, 10, 10, 44); // 2. the clear passage inside the wall is open (the door floor shows through when the grille is up)
  barrier(c, o, open); // 3. the movable grille
  frame(c, o, wall); // 4. the permanent structure, over the grille (occludes its top on the face-on gate)
  return c;
}

// ---------------------------------------------------------------------------------------------------------------------
// v9 (owner brief 2026-10-12, "single gate per blocked passage"): ONE portcullis at the room threshold, on the closed-room
// side (mazeLayout puts it on the `to` room of a door edge). Reference = the owner's screenshot: a top-down portcullis in a
// north doorway, a lintel over the passage mouth, bars from the lintel to the floor line, the passage floor visible through
// the gaps. North presentation first (face-on, like the north wall); the other three are adapted once it is approved.
// v9b (owner 2026-10-13: "a heavy iron portcullis recessed into a sandstone doorway, not a metal window inserted into it"):
//   no posts — the wall's own jambs are the frame; a heavy lintel of two blocks in the wall's stone resting over the passage
//   mouth, with a near-black slot in its underside the gate drops out of; the opening behind the gate is shaded (translucent,
//   darkest under the lintel) so the gate sits recessed; four heavy 5-px bars of warm dark iron with seeded wear, a subtle top
//   member and one reinforcement, no bronze. gate_top_* 44×32 at cell (58, −8): rows 0–7 = the lintel (cell y −8…−1, between the corridor walls),
//   rows 8–31 = the doorway (cell y 0–23); the piece is exactly the 44-px clear opening — nothing is drawn over any stone.
//   Stationary frame: the lintel + slot (+ the wall's jambs). Movable barrier: top member + bars + reinforcement.
const S = { // sandstone (the wall's own palette) and warm dark iron
  lit: '#8c6444', face: '#825c3f', faceDk: '#77553a', joint: '#593f2b', under: '#3d2c1e', slot: '#1e1610',
  // bar ramp (v9c: more dimensional, distinct at 1×, never bright silver; v9f, owner 2026-10-13 after a side-by-side: pulled toward the
  // board's own darks and browns — the dark edge is the kit's outline black #2c2016): lit edge → mid → body → shadow → dark edge
  ironLit: '#7f6e5b', ironMid: '#605244', iron: '#4c4034', ironDk: '#342a21', ironEdge: '#2c2016', rust: '#5c4634', rustLit: '#6e5440', pit: '#2a2016', nick: '#8c7a66',
};
let seed9 = 11; const rnd9 = () => { seed9 = (seed9 * 1103515245 + 12345) & 0x7fffffff; return seed9 / 0x7fffffff; };
/**
 * `head`: 'lintel' = the north presentation (8 rows of the top wall's own course + slot above the 24-row barrier, 44×32);
 * 'hang' = the south presentation, option 1 (owner compare 2026-10-13): the bottom wall band IS the lintel seen from above, the
 * piece starts with a 2-row underside + slot at the band's far edge and the same 24-row barrier hangs below it over the
 * passage mouth (44×26 at cell (58, 158)); the barrier rows are byte-identical to the north gate's.
 */
function thresholdGate(open, head = 'lintel') {
  const HEAD = head === 'lintel' ? 8 : 2;
  const W = 44, H = HEAD + 24, c = canvas(W, H); const { put, rect } = c; // v9d: the lintel spans the 44-px opening only and butts against the corridor walls (owner: its ends over the end blocks clipped their masonry)
  // translucent darkening: over a transparent pixel = black with that alpha (shadow on the floor beneath); over an opaque pixel = the pixel darkened
  const darken = (x, y, a) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4, d = c.png.data; if (d[o + 3] === 255) { const k = 1 - a / 255; d[o] = Math.round(d[o] * k); d[o + 1] = Math.round(d[o + 1] * k); d[o + 2] = Math.round(d[o + 2] * k); } else { d[o] = 0; d[o + 1] = 0; d[o + 2] = 0; d[o + 3] = Math.min(255, Math.max(d[o + 3], a)); } };
  // the lintel: two heavy blocks across the passage mouth, resting on the corridor walls at both ends
  // the lintel IS the top wall's own course (v9e, owner: "it needs to fit the other top walls"): rows 0–5 copied from
  // wall_top_01 cols 2–45 — ledge, block-top outline, the faces of two blocks with their joint — then the underside and the slot
  if (head === 'lintel') { const band = PNG.sync.read(fs.readFileSync('art/gen/wall_top_01.png')); for (let y = 0; y < 6; y++) for (let x = 0; x < W; x++) { const h = wallPx(band, 2 + x, y); if (h) put(x, y, h); } }
  rect(0, HEAD - 2, W, 1, S.under);
  rect(0, HEAD - 1, W, 1, S.slot); // the slot in the underside the portcullis drops out of
  const ox0 = 0, ow = 44, top = HEAD, bottom = HEAD + 24; // the opening (north: cell y 0–23; south: cell y 160–183, the passage mouth)
  // the recess: the doorway floor behind the gate, in the lintel's shadow — darkest at the top, lighter toward the sill
  const shade = open ? [120, 80, 50] : Array.from({ length: bottom - top }, (_, k) => Math.round(185 - (115 * k) / (bottom - top - 1)));
  shade.forEach((a, k) => { for (let x = ox0; x < ox0 + ow; x++) darken(x, top + k, a); });
  // four 5-px bars, inset 1 px from the jambs (the gate hangs in the opening, not flush with the wall front); 7-px gaps, the cast shadow fills the right margin
  const bars = [1, 13, 25, 37];
  const barH = open ? 4 : bottom - top; // closed: from behind the lintel to the sill; open: raised, tips under the slot
  for (const x of bars) { rect(x, top, 1, barH, S.ironLit); put(x + 1, top, S.ironMid); rect(x + 1, top, 1, barH, S.ironMid); rect(x + 2, top, 1, barH, S.iron); rect(x + 3, top, 1, barH, S.ironDk); rect(x + 4, top, 1, barH, S.ironEdge); }
  if (!open) {
    const ry = top + 13; rect(ox0 + 1, ry, ow - 2, 1, S.iron); rect(ox0 + 1, ry + 1, ow - 2, 1, S.ironDk); // one subtle reinforcement, behind the jambs' edge
    bars.forEach((x, i) => { if (i % 2 === 0) put(x + 2, ry, S.ironMid); });
    for (const x of bars) { // wear, seeded: rust on the lit edge and body, pits, a lit nick or two — the bars stay whole
      for (let n = 0; n < 4; n++) { const y = top + 1 + Math.floor(rnd9() * (barH - 2)); put(x + (rnd9() < 0.5 ? 0 : 1), y, rnd9() < 0.6 ? S.rust : S.rustLit); }
      for (let n = 0; n < 3; n++) put(x + 1 + Math.floor(rnd9() * 2), top + 1 + Math.floor(rnd9() * (barH - 2)), S.pit);
      if (rnd9() < 0.7) put(x, top + 1 + Math.floor(rnd9() * (barH - 2)), S.nick);
    }
    for (const x of bars) for (let y = top; y < bottom; y++) { darken(x + 5, y, 95); darken(x + 6, y, 45); } // the bars' cast shadow on the floor behind them (light from the top-left)
    for (let y = ry; y < ry + 2; y++) for (let x = ox0; x < ox0 + ow; x++) darken(x, y + 2, 70); // the reinforcement's shadow
  }
  // mounted BEHIND the lintel: its shadow falls over the top of the bars, which continue up into the slot
  [150, 105, 60].forEach((a, k) => { for (let x = ox0; x < ox0 + ow; x++) darken(x, top + k, open ? Math.round(a * 0.6) : a); });
  return c;
}
save('gate_top_closed_01', thresholdGate(false));
save('gate_top_open_01', thresholdGate(true));
// south threshold: GATE_SOUTH=hang (default, option 1: hanging below the band over the passage mouth) | rise (option 2: the north piece standing on the band, rising over the room floor)
const SOUTH = process.env.GATE_SOUTH || 'hang';
save('gate_bottom_closed_01', thresholdGate(false, SOUTH === 'rise' ? 'lintel' : 'hang'));
save('gate_bottom_open_01', thresholdGate(true, SOUTH === 'rise' ? 'lintel' : 'hang'));
for (const open of [false, true]) for (const side of ['left', 'right']) save(`gate_${side}_${open ? 'open' : 'closed'}_01`, gate(side, open)); // v8 pieces until adapted to v9
