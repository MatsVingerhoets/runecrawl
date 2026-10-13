// Gate system HD v9 (board-hd-04; owner briefs 2026-10-12/13): ONE portcullis per blocked passage, at the doorway threshold on
// the closed-room side (mazeLayout draws it on the `to` room of a door edge; the generator points door edges into the deeper room).
// Hand-authored at 1× — no image generation. Pieces are exactly the doorway's clear opening (nothing over masonry):
//   gate_top_*    44×32 at cell (58, −8): the top wall's own course as the lintel + slot, the barrier hanging to the sill (face-on)
//   gate_bottom_* 44×26 at cell (58, 158): the band is the lintel seen from above; slot inside its far edge, the barrier hangs over the passage mouth
//   gate_left/right_* 16×48 at the side doorway: see sideGate9() — the band is a wall top, two candidate presentations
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
// south threshold: hanging below the band over the passage mouth (owner's pick 2026-10-13 over the 'rise' alternative, history 3a1e526)
save('gate_bottom_closed_01', thresholdGate(false, 'hang'));
save('gate_bottom_open_01', thresholdGate(true, 'hang'));
/**
 * East / west thresholds (v9, owner compare 2026-10-13). The side bands are wall TOPS seen from above, so a portcullis across
 * an east/west doorway has no visible face. Two candidates, both exactly the doorway's 16×48 footprint (the door piece: jambs
 * at rows 0–1 / 46–47 stay the door piece's, the piece draws only across the 44-px opening):
 *   'top'   — the housing seen from above: an 8-px stone threshold band across the opening (the band's palette) with a 5-px
 *             near-black slot, the four bar ENDS as 5×5 iron squares in it joined by the top rail, a cast shadow on the floor
 *             on the room side. Open: the housing with an empty slot.
 *   'cross' — the rotated convention (Buch / Zelda-like): the gate hangs from a slot at the corridor-side edge and its four
 *             5-px bars cross the band's thickness toward the room, over a translucent recess, cast shadows below them.
 *             Open: the slot with 4-px bar tips.
 * `k` = distance from the room side (left gate: room side is x 15; right gate: x 0).
 */
function sideGate9(open, side, mode) {
  const W = 16, H = 48, c = canvas(W, H); const { put } = c;
  const col = (k) => (side === 'left' ? W - 1 - k : k);
  const darken = (x, y, a) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4, d = c.png.data; if (d[o + 3] === 255) { const f = 1 - a / 255; d[o] = Math.round(d[o] * f); d[o + 1] = Math.round(d[o + 1] * f); d[o + 2] = Math.round(d[o + 2] * f); } else { d[o] = 0; d[o + 1] = 0; d[o + 2] = 0; d[o + 3] = Math.min(255, Math.max(d[o + 3], a)); } };
  const oy0 = 2, oh = 44; // the clear opening, rows 2–45
  const bars = [3, 15, 27, 39]; // bar positions along the opening (5 px each, pitch 12), centred
  if (mode === 'top') {
    const k0 = 4; // the housing band: k 4–11 (x 4–11 either way)
    for (let y = oy0; y < oy0 + oh; y++) { put(col(k0 + 7), y, S.lit); put(col(k0 + 6), y, S.face); put(col(k0 + 1), y, S.faceDk); put(col(k0), y, S.under); for (let k = k0 + 2; k <= k0 + 5; k++) put(col(k), y, S.slot); }
    put(col(k0 + 7), oy0, S.under); put(col(k0 + 7), oy0 + oh - 1, S.under);
    if (!open) {
      for (const y of bars) for (let dy = 0; dy < 5; dy++) for (let dk = 0; dk < 5; dk++) { // the bar ends: 5×5 iron, lit toward the top-left
        const t = dy === 0 || dk === 4 ? S.ironLit : dy === 4 || dk === 0 ? S.ironEdge : dy === 3 || dk === 1 ? S.ironDk : dy === 1 ? S.ironMid : S.iron;
        put(col(k0 + 1 + dk), y + dy, t);
      }
      for (let y = oy0 + 1; y < oy0 + oh - 1; y++) if (!bars.some((b) => y >= b && y < b + 5)) { put(col(k0 + 3), y, S.ironDk); put(col(k0 + 4), y, S.iron); } // the top rail joining the bar ends
      for (let y = oy0; y < oy0 + oh; y++) { darken(col(k0 - 1), y, 95); darken(col(k0 - 2), y, 45); } // cast shadow on the floor, room side
      for (const y of bars) { put(col(k0 + 2), y + 1 + Math.floor(rnd9() * 3), S.rust); if (rnd9() < 0.5) put(col(k0 + 3), y + Math.floor(rnd9() * 5), S.pit); }
    }
  } else {
    // 'cross': slot at the corridor-side edge (k 15, 14), bars from k 13 toward the room (k 0)
    for (let y = oy0; y < oy0 + oh; y++) { put(col(15), y, S.slot); put(col(14), y, S.under); }
    const shade = open ? [120, 80, 50] : Array.from({ length: 14 }, (_, i) => Math.round(185 - (115 * i) / 13));
    shade.forEach((a, i) => { for (let y = oy0; y < oy0 + oh; y++) darken(col(13 - i), y, a); });
    const len = open ? 4 : 14;
    for (const y of bars) for (let i = 0; i < len; i++) { const x = col(13 - i); put(x, y, S.ironLit); put(x, y + 1, S.ironMid); put(x, y + 2, S.iron); put(x, y + 3, S.ironDk); put(x, y + 4, S.ironEdge); }
    if (!open) {
      const rk = 7; for (let y = oy0; y < oy0 + oh; y++) { put(col(rk), y, S.iron); put(col(rk - 1), y, S.ironDk); } // one reinforcement crossing the bars
      bars.forEach((y, i) => { if (i % 2 === 0) put(col(rk), y + 2, S.ironMid); });
      for (const y of bars) for (let i = 0; i < 14; i++) { darken(col(13 - i), y + 5, 95); darken(col(13 - i), y + 6, 45); } // cast shadows below the bars
      for (const y of bars) { put(col(2 + Math.floor(rnd9() * 10)), y + (rnd9() < 0.5 ? 0 : 1), S.rust); put(col(2 + Math.floor(rnd9() * 10)), y + 2, S.pit); }
    }
    [150, 105, 60].forEach((a, i) => { for (let y = oy0; y < oy0 + oh; y++) darken(col(13 - i), y, open ? Math.round(a * 0.6) : a); }); // the slot's shadow over the bar roots
  }
  return c;
}
const SIDE = process.env.GATE_SIDE || 'cross'; // compare 2026-10-13: GATE_SIDE=top | cross (cross installed as the recommendation, pending the owner's pick)
for (const open of [false, true]) for (const side of ['left', 'right']) save(`gate_${side}_${open ? 'open' : 'closed'}_01`, sideGate9(open, side, SIDE));
