// Gate kit HD v7 — square gates cut into the wall (board-hd-04; owner 2026-10-12, after the Raou reference
// client/public/art/ref/gates-raou-front-arches.png: "make them square instead of arched … it needs to look like it was meant to be there").
// Every piece STARTS as the pixels of the wall it sits in (so margins and jambs ARE the wall), then the opening is cut in:
// joint lines along the stone edges, a near-black recess, a bronze header rail bolted under the stone with the bars hanging
// from it, one or two riveted crossbars, seeded wear (tarnish streaks + patina spots — no breaks, the bars run whole to the
// floor). Open = the same housing with 2-px bar tips under the rail and the opening transparent (the door floor shows).
// Top closed APPROVED by the owner 2026-10-12 ("we got something great now") — keep its pixels byte-identical when touching this file.
//   gate_top_*    64×24 ← wall_top_01 cols 32–95 (gate at cell x 48, band at x 16); 3-row lintel of two wall-sized blocks; opening x 10–53, rows 6–23
//   gate_bottom_* 64×24 ← wall_bottom_01 cols 32–95 (rows 0–15) + 8 rows standing into the passage mouth (GATE_DROP; only the bars continue there, the corridor floor shows between them);
//                 3-row lintel course under the wall's edge; opening x 10–53, rows 6–23 — as tall as the top gate (owner: "the dwarf version")
//   gate_left_*   16×64 ← wall_left_01 rows 28–91 (gate at cell y 52, wall at y 24); the bottom gate's construction turned, inside the wall: see sideGate()
//   gate_right_*  16×64 ← wall_right_01 rows 28–91; mirror of left
// Usage: node scripts/gate-arch-hd.mjs → art/gen/gate_{top,bottom,left,right}_{closed,open}_01.png, then npm run art:build
import fs from 'node:fs';
import { PNG } from 'pngjs';

const BAR_PITCH = 5; // 3-px bars, 2-px gaps (the Raou lattice variant with rails every 5 rows read as a grate at 1× and was dropped)
const T = {
  recess: '#2c2016', // near-black wall tone — the darkness is the barrier
  joint: '#593f2b',  // mortar joint tone: the cut stone edges around the opening
  // the metal: a muted bronze ramp (owner 2026-10-12: "more bronze like in colour and shades"; then "a bit darker"; then "30% darker" — every metal tone ×0.7)
  barDk: '#2b1c0b',  // bar shadow side
  bar: '#4a3011',    // bar body
  barLit: '#644619', // bar lit edge (owner 2026-10-12: a bit darker)
  head: '#896c2a',   // the lit head / rivet — the only bright pixel, used sparingly
  rail: '#4a3011',   // crossbar body
  railDk: '#2b1c0b', // crossbar shadow line
  // wear (owner 2026-10-12: "bronze that is losing its colour"): dull tarnish over the lit edge and a few patina spots; the bars run whole to the sill
  tarnish: '#3f301b',
  patina: '#344b3b',
  patinaDk: '#213f32',
};
// seeded wear so every build draws the same pixels
let seed = 7; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (W, H) => {
  const png = new PNG({ width: W, height: H });
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const get = (x, y) => { if (x < 0 || y < 0 || x >= W || y >= H) return 0; return png.data[(y * W + x) * 4 + 3]; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  return { png, put, get, rect, W, H };
};
const save = (name, { png }) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };

/**
 * One gate piece. The canvas starts as the wall's pixels at (wx, wy); the opening [ox0..ox1] × [oy0..oy1] is cut into it.
 * lintel (top gate only): rows top..bot of a stone course over the opening, tiled from the wall's own block face, with
 * brick joints every brickLen px. crossAt: rows of the riveted crossbars. topJoint / bottomJoint: a joint line along the
 * stone edge above / below the opening when there is no lintel there (bottom and side gates).
 */
function gate({ wallFile, wx, wy, W, H, ox0, ox1, oy0, oy1, lintel = null, crossAt = [], topJoint = false, bottomJoint = false, open = false, dropFrom = Infinity }) {
  const wall = PNG.sync.read(fs.readFileSync(wallFile));
  const c = canvas(W, H); const { put, rect } = c;
  const hex = (i) => '#' + [0, 1, 2].map((k) => wall.data[i + k].toString(16).padStart(2, '0')).join('');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((wy + y) * wall.width + wx + x) * 4; if (wall.data[i + 3]) put(x, y, hex(i)); }
  if (lintel) { // a stone course over the opening: its face tiled from a plain stretch of the wall's block face, two wall-sized blocks
    const { top, bot, brickLen, brickOff } = lintel; const faceX0 = wx + 2, faceW = 18;
    for (let y = top; y <= bot; y++) for (let x = ox0 - 1; x <= ox1 + 1; x++) { const sx = faceX0 + ((x - ox0 + 7) % faceW); put(x, y, hex(((wy + y) * wall.width + sx) * 4)); }
    rect(ox0 - 1, top, 1, bot - top + 1, T.joint); rect(ox1 + 1, top, 1, bot - top + 1, T.joint); // the course ends on the jambs
    for (let x = ox0 - 1 + brickOff; x <= ox1; x += brickLen) rect(x, top, 1, bot - top + 1, T.joint);
    rect(ox0 - 1, bot + 1, ox1 - ox0 + 3, 1, T.joint); // the joint under the course
  }
  if (topJoint) rect(ox0 - 1, oy0 - 1, ox1 - ox0 + 3, 1, T.joint);
  if (bottomJoint) rect(ox0 - 1, oy1 + 1, ox1 - ox0 + 3, 1, T.joint);
  rect(ox0 - 1, oy0, 1, oy1 - oy0 + 1, T.joint); rect(ox1 + 1, oy0, 1, oy1 - oy0 + 1, T.joint); // jamb faces: the stone edge catching light
  if (open) { for (let y = oy0; y <= oy1; y++) for (let x = ox0; x <= ox1; x++) c.png.data[(y * W + x) * 4 + 3] = 0; } // raised: the door floor shows
  else rect(ox0, oy0, ox1 - ox0 + 1, oy1 - oy0 + 1, T.recess);
  // the bronze header rail bolted under the stone (owner: the lintel must belong with the gate), 1 px over each jamb face + bracket feet
  rect(ox0 - 1, oy0, ox1 - ox0 + 3, 1, T.rail); rect(ox0 - 1, oy0 + 1, ox1 - ox0 + 3, 1, T.railDk);
  put(ox0 - 1, oy0 + 2, T.railDk); put(ox1 + 1, oy0 + 2, T.railDk);
  const top = oy0 + 2, floor = oy1 + 1;
  const bars = []; for (let x = ox0 + 1; x + 2 <= ox1; x += BAR_PITCH) bars.push(x);
  const barAt = (x, y0, h) => { rect(x, y0, 1, h, T.barLit); rect(x + 1, y0, 1, h, T.bar); rect(x + 2, y0, 1, h, T.barDk); }; // lit edge, body, shadow
  if (!open) {
    for (const x of bars) barAt(x, top, floor - top);
    for (const x of bars) { // wear — the rnd() call order is part of the approved top gate, keep it
      if (rnd() < 0.7) { const y0 = top + 1 + Math.floor(rnd() * (floor - top - 5)), h = 2 + Math.floor(rnd() * 3); rect(x, y0, 1, h, T.tarnish); }
      rnd();
      if (rnd() < 0.35) { const y = top + 2 + Math.floor(rnd() * (floor - top - 4)); put(x + 1, y, T.patina); if (rnd() < 0.5) put(x + 1, y + 1, T.patinaDk); }
    }
    for (const y of crossAt) { rect(ox0, y, ox1 - ox0 + 1, 1, T.rail); rect(ox0, y + 1, ox1 - ox0 + 1, 1, T.railDk); bars.forEach((x, i) => { if (i % 2 === 0) put(x + 1, y, T.head); }); for (let k = 0; k < 3; k++) { const x = ox0 + 2 + Math.floor(rnd() * (ox1 - ox0 - 4)); rect(x, y, 2, 1, T.tarnish); } }
  } else {
    for (const x of bars) barAt(x, top, 2);
  }
  bars.forEach((x, i) => { if (i % 2 === 1) put(x + 1, oy0, T.head); }); // rivet heads on the header rail
  // rows from dropFrom stand in the passage mouth, past the wall (GATE_DROP): only the bars continue there, the corridor floor
  // shows between them — no recess, no jamb lines (owner 2026-10-12: painted over the corridor they read as placed ON the wall)
  for (let y = dropFrom; y < H; y++) for (let x = 0; x < W; x++) { const onBar = !open && bars.some((bx) => x >= bx && x <= bx + 2); if (!onBar) c.png.data[(y * W + x) * 4 + 3] = 0; }
  return c;
}


/**
 * Side gate (owner 2026-10-12, after the in-scene mock: "make them less wide so it looks more top down; when the gate is
 * open you should just see the top part of the bar stick out from the tile"). The bottom gate's construction turned 90°,
 * kept INSIDE the wall's 16 px: from the room side — inner edge 2 | stone course 3 | edge line 1 | rail 2 | bars 8 to the
 * wall's outer edge. Bars cross the doorway slot (3 px thick, lit top row), one crossbar, rivets on the rail, seeded wear.
 * Open: only 2-px bar tips sticking out of the wall tile where the rail was — no rail, no recess, nothing over the stone.
 */
function sideGate({ side, open }) {
  const wall = PNG.sync.read(fs.readFileSync(`art/gen/wall_${side}_01.png`));
  const W = 16, H = 64, c = canvas(W, H); const { put, rect } = c;
  const hex = (i) => '#' + [0, 1, 2].map((k) => wall.data[i + k].toString(16).padStart(2, '0')).join('');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((28 + y) * wall.width + x) * 4; if (wall.data[i + 3]) put(x, y, hex(i)); }
  const oy0 = 10, oy1 = 53; // the opening along the wall (door rows 8–55 minus the 2-px jamb lines)
  const col = (k) => (side === 'left' ? W - 1 - k : k); // k = 0 at the room side
  const span = (k0, k1) => [Math.min(col(k0), col(k1)), Math.abs(col(k1) - col(k0)) + 1]; // x, w of columns k0..k1
  const bars = []; for (let y = oy0 + 1; y + 2 <= oy1; y += BAR_PITCH) bars.push(y);
  if (open) { // the gate drawn back into the wall: only the bar tips show
    const [tx, tw] = span(8, 9);
    for (const y of bars) { rect(tx, y, tw, 1, T.barLit); rect(tx, y + 1, tw, 1, T.bar); rect(tx, y + 2, tw, 1, T.barDk); }
    return c;
  }
  const LIGHTER = { '#825c3f': '#8c6444', '#8c6444': '#966b49', '#77553a': '#825c3f', '#6d4e35': '#77553a' };
  for (let k = 2; k <= 4; k++) for (let y = oy0 - 1; y <= oy1 + 1; y++) { const sy = 28 + 2 + ((y - oy0 + 7) % 18); const i = (sy * wall.width + (side === 'left' ? 13 - (k - 2) : 2 + (k - 2))) * 4; const h = hex(i); put(col(k), y, LIGHTER[h] || h); } // the course, tiled from the wall's own face
  { const [cx, cw] = span(2, 4); for (const y of [oy0 - 1, oy1 + 1, oy0 - 1 + 22]) rect(cx, y, cw, 1, T.joint); } // block joints: ends + the middle
  rect(col(5), oy0 - 1, 1, oy1 - oy0 + 3, T.joint); // the edge line under the course
  for (let k = 6; k <= 15; k++) { put(col(k), oy0 - 1, T.joint); put(col(k), oy1 + 1, T.joint); } // the stone edges above and below the opening
  { const [rx, rw] = span(6, 15); rect(rx, oy0, rw, oy1 - oy0 + 1, T.recess); }
  rect(col(6), oy0 - 1, 1, oy1 - oy0 + 3, T.rail); rect(col(7), oy0 - 1, 1, oy1 - oy0 + 3, T.railDk); // the rail
  const [bx, bw] = span(8, 15); // bars: 8 px from the rail to the wall's outer edge
  for (const y of bars) { rect(bx, y, bw, 1, T.barLit); rect(bx, y + 1, bw, 1, T.bar); rect(bx, y + 2, bw, 1, T.barDk); }
  { const cx = col(12); rect(cx, oy0, 1, oy1 - oy0 + 1, T.rail); rect(cx + (side === 'left' ? -1 : 1), oy0, 1, oy1 - oy0 + 1, T.railDk); bars.forEach((y, i) => { if (i % 2 === 0) put(cx, y + 1, T.head); }); } // one crossbar
  bars.forEach((y, i) => { if (i % 2 === 1) put(col(6), y + 1, T.head); }); // rivets on the rail
  for (const y of bars) { if (rnd() < 0.7) { const x0 = bx + 1 + Math.floor(rnd() * 4), w = 2 + Math.floor(rnd() * 2); rect(x0, y, w, 1, T.tarnish); } rnd(); if (rnd() < 0.35) { const x = bx + 1 + Math.floor(rnd() * 5); put(x, y + 1, T.patina); if (rnd() < 0.5) put(x + 1, y + 1, T.patinaDk); } }
  return c;
}
for (const open of [false, true]) {
  const st = open ? 'open' : 'closed';
  save(`gate_top_${st}_01`, gate({ wallFile: 'art/gen/wall_top_01.png', wx: 32, wy: 0, W: 64, H: 24, ox0: 10, ox1: 53, oy0: 6, oy1: 23, lintel: { top: 2, bot: 4, brickLen: 22, brickOff: 22 }, crossAt: [15], open }));
  save(`gate_bottom_${st}_01`, gate({ wallFile: 'art/gen/wall_bottom_01.png', wx: 32, wy: 0, W: 64, H: 24, ox0: 10, ox1: 53, oy0: 6, oy1: 23, lintel: { top: 2, bot: 4, brickLen: 22, brickOff: 22 }, crossAt: [13], open, dropFrom: 16 })); // owner 2026-10-12: the bottom gate needs the stones on top too, and the same height as the top gate; past the wall only the bars continue → the same 3-row lintel course under the wall's edge
  save(`gate_left_${st}_01`, sideGate({ side: 'left', open }));
  save(`gate_right_${st}_01`, sideGate({ side: 'right', open }));
}
