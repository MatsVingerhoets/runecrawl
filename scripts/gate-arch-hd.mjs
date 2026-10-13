// Gate system HD v9 (board-hd-04; owner briefs 2026-10-12/13): ONE portcullis per blocked passage, at the doorway threshold on
// the closed-room side (mazeLayout draws it on the `to` room of a door edge; the generator points door edges into the deeper room).
// Hand-authored at 1× — no image generation. Pieces are exactly the doorway's clear opening (nothing over masonry):
// v10 (owner 2026-10-13, "redefine the gate system from first principles"): every piece = the same THREE parts —
//   1. fixed doorway frame (both states): a sandstone LINTEL = the wall's own course bridging the opening (north: raised above
//      the top wall's edge; south: the bottom band's course at the band's level; east/west: the band's jamb stone that is
//      already there, its south face shown like the north wall's), its UNDERSIDE + SLOT (2 rows) and the RECESS (translucent black) that makes the opening a hole;
//   2. closed barrier: 5-px bars of warm dark iron hanging from the slot through the whole opening (north/south: four bars
//      with 8-px gaps and a reinforcement; east/west: a small two-bar gate standing inside the recessed opening);
//   3. open remainder: frame + slot + 4-px bar tips, the opening clear.
//   gate_top_*    44×32 at cell (58, −8): lintel from wall_top_01 + slot, bars to the sill   (thresholdGate(open, 'wall_top_01'))
//   gate_bottom_* 44×32 at cell (58, 144): lintel from wall_bottom_01 + slot, bars hanging 16 px into the corridor mouth (thresholdGate(open, 'wall_bottom_01'))
//   gate_left/right_* 16×48 at cell (0/144, 60): the upper jamb's face + slot over a recessed opening, a small two-bar gate inside it (sideGate(open))
// Barrier: four 5-px bars of warm dark iron (5-step ramp, the dark edge = the kit's outline black), seeded wear, one reinforcement,
// cast shadows on a translucent recess; open = bar tips under the slot, the opening clear. v8 and older: git history (≤ 35d0b75).
// Usage: node scripts/gate-arch-hd.mjs → art/gen/gate_*_01.png, then npm run art:build
import fs from 'node:fs';
import { PNG } from 'pngjs';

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
 * North and south threshold gates — ONE piece, 44×32: lintel (rows 0–5 = the wall's own course, copied from `band` cols 2–45),
 * underside + slot (rows 6–7), then the 24-row barrier. North: raised 8 px above the top wall's edge, bars over the wall face
 * to the sill. South: the lintel sits at the band's level (cell y 144–149, the band's course continuing over the door), the
 * bars hang 8 px over the door strip and 16 px into the corridor mouth (corridors draw before cells). v10 — the owner:
 * "the bottom gate must not feel like bars without a proper top mounting structure" (the v9 'hang' head was 2 rows).
 */
function thresholdGate(open, band = 'wall_top_01') {
  const HEAD = 8;
  const W = 44, H = HEAD + 24, c = canvas(W, H); const { put, rect } = c; // v9d: the lintel spans the 44-px opening only and butts against the corridor walls (owner: its ends over the end blocks clipped their masonry)
  // translucent darkening: over a transparent pixel = black with that alpha (shadow on the floor beneath); over an opaque pixel = the pixel darkened
  const darken = (x, y, a) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4, d = c.png.data; if (d[o + 3] === 255) { const k = 1 - a / 255; d[o] = Math.round(d[o] * k); d[o + 1] = Math.round(d[o + 1] * k); d[o + 2] = Math.round(d[o + 2] * k); } else { d[o] = 0; d[o + 1] = 0; d[o + 2] = 0; d[o + 3] = Math.min(255, Math.max(d[o + 3], a)); } };
  // the lintel: two heavy blocks across the passage mouth, resting on the corridor walls at both ends
  // the lintel IS the top wall's own course (v9e, owner: "it needs to fit the other top walls"): rows 0–5 copied from
  // wall_top_01 cols 2–45 — ledge, block-top outline, the faces of two blocks with their joint — then the underside and the slot
  { const wall = PNG.sync.read(fs.readFileSync(`art/gen/${band}.png`)); for (let y = 0; y < 6; y++) for (let x = 0; x < W; x++) { const h = wallPx(wall, 2 + x, y); if (h) put(x, y, h); } }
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
// south threshold: the same piece with the bottom band's course as the lintel (v10; the v9 2-row hanging head: history 999397d)
save('gate_bottom_closed_01', thresholdGate(false, 'wall_bottom_01'));
save('gate_bottom_open_01', thresholdGate(true, 'wall_bottom_01'));
/**
 * East / west thresholds, v10b (owner 2026-10-13, Zelda side-door reference for perspective only: "represent a recessed side
 * doorway in the wall, and place a gate inside that recessed opening — the doorway shape and shadow do the readability work").
 * The piece is the door rect, 16×48, three parts: (1) permanent doorway/recess — the upper jamb's south FACE is visible in this
 * projection exactly like the north wall's face, so rows 0–5 are the north wall's face pixels (wall_top_01 rows 13–18, a
 * joint-free window) standing over the top of the opening (the perspective cheat that carves the doorway into the wall),
 * then the underside + slot (rows 6–7) and the recess shadow over the opening (rows 8–45; the door's bottom jamb line stays);
 * (2) closed barrier — a SMALL gate inside the recess: two of the same 5-px bars abutting at x 3 / 8 with 3 px of dark recess
 * on both sides and 2 rows of recess floor below (rows 8–43), seeded wear, cast shadow to the right, the slot's shadow over the
 * roots — no reinforcement; (3) open — the same doorway (face, slot, a light recess fading down the opening) with 4-px tips, the floor showing.
 * Rejected: v8 rotation, 'top' / 'cross' / 'slice' (0757ee5, 5aad5d9), v9g seats (999397d), v10 edge-to-edge slab (e2431e1).
 */
function sideGate(open) {
  const W = 16, H = 48, c = canvas(W, H); const { put, rect } = c;
  const darken = (x, y, a) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4, d = c.png.data; if (d[o + 3] === 255) { const f = 1 - a / 255; d[o] = Math.round(d[o] * f); d[o + 1] = Math.round(d[o + 1] * f); d[o + 2] = Math.round(d[o + 2] * f); } else { d[o] = 0; d[o + 1] = 0; d[o + 2] = 0; d[o + 3] = Math.min(255, Math.max(d[o + 3], a)); } };
  { const wall = PNG.sync.read(fs.readFileSync('art/gen/wall_top_01.png')); for (let y = 0; y < 6; y++) for (let x = 0; x < W; x++) { const h = wallPx(wall, 25 + x, 13 + y); if (h) put(x, y, h); } }
  rect(0, 6, W, 1, S.under); rect(0, 7, W, 1, S.slot);
  const top = 8, bottom = 46; // the opening below the jamb face
  const shade = open ? Array.from({ length: bottom - top }, (_, k) => [120, 80, 50][k] ?? Math.round(50 - (35 * k) / (bottom - top - 1))) : Array.from({ length: bottom - top }, (_, k) => Math.round(185 - (115 * k) / (bottom - top - 1)));
  shade.forEach((a, k) => { for (let x = 0; x < W; x++) darken(x, top + k, a); });
  const bars = [3, 8]; const barH = open ? 4 : bottom - top - 2;
  for (const x of bars) { rect(x, top, 1, barH, S.ironLit); rect(x + 1, top, 1, barH, S.ironMid); rect(x + 2, top, 1, barH, S.iron); rect(x + 3, top, 1, barH, S.ironDk); rect(x + 4, top, 1, barH, S.ironEdge); }
  if (!open) {
    for (const x of bars) { for (let n = 0; n < 5; n++) { const y = top + 1 + Math.floor(rnd9() * (barH - 2)); put(x + (rnd9() < 0.5 ? 0 : 1), y, rnd9() < 0.6 ? S.rust : S.rustLit); } for (let n = 0; n < 3; n++) put(x + 1 + Math.floor(rnd9() * 2), top + 1 + Math.floor(rnd9() * (barH - 2)), S.pit); if (rnd9() < 0.7) put(x, top + 1 + Math.floor(rnd9() * (barH - 2)), S.nick); }
    for (let y = top; y < top + barH; y++) { darken(13, y, 95); darken(14, y, 45); }
  }
  [150, 105, 60].forEach((a, k) => { for (let x = 0; x < W; x++) darken(x, top + k, open ? Math.round(a * 0.6) : a); });
  return c;
}
for (const open of [false, true]) for (const side of ['left', 'right']) save(`gate_${side}_${open ? 'open' : 'closed'}_01`, sideGate(open));
