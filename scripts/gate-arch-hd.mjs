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
//   gate_left_*   16×64 ← wall_left_01 rows 28–91 (gate at cell y 52, wall at y 24); opening x 2–12, rows 10–53 (wall above / below)
//   gate_right_*  16×64 ← wall_right_01 rows 28–91; opening x 3–13 (mirror of left)
// Usage: node scripts/gate-arch-hd.mjs → art/gen/gate_{top,bottom,left,right}_{closed,open}_01.png, then npm run art:build
import fs from 'node:fs';
import { PNG } from 'pngjs';

const BAR_PITCH = 5; // 3-px bars, 2-px gaps (the Raou lattice variant with rails every 5 rows read as a grate at 1× and was dropped)
const T = {
  recess: '#2c2016', // near-black wall tone — the darkness is the barrier
  joint: '#593f2b',  // mortar joint tone (lintel course joints)
  edge: '#2c2016',   // the opening's edge: the wall's outline tone, not a mortar joint (owner 2026-10-12: the opening read as a recoloured block)
  recessLo: '#3e2c1e', // the recess lightens toward the floor, where the passage shows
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
function gate({ wallFile, wx, wy, W, H, ox0: OX0, ox1: OX1, oy0: OY0, oy1, lintel = null, crossAt = [], topJoint = false, bottomJoint = false, open = false, dropFrom = Infinity, reveal = 0, shade = null }) {
  let ox0 = OX0, ox1 = OX1, oy0 = OY0;
  const wall = PNG.sync.read(fs.readFileSync(wallFile));
  const c = canvas(W, H); const { put, rect } = c;
  const hex = (i) => '#' + [0, 1, 2].map((k) => wall.data[i + k].toString(16).padStart(2, '0')).join('');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((wy + y) * wall.width + wx + x) * 4; if (wall.data[i + 3]) put(x, y, hex(i)); }
  if (lintel) { // a stone course over the opening: its face tiled from a plain stretch of the wall's block face, two wall-sized blocks
    const { top, bot, brickLen, brickOff } = lintel; const faceX0 = wx + 2, faceW = 18;
    const LIGHTER = { '#825c3f': '#8c6444', '#8c6444': '#966b49', '#77553a': '#825c3f', '#6d4e35': '#77553a' }; // the lintel stones one step lighter than the wall: a built lintel, not a cut-out
    for (let y = top; y <= bot; y++) for (let x = ox0 - 1; x <= ox1 + 1; x++) { const sx = faceX0 + ((x - ox0 + 7) % faceW); const h = hex(((wy + y) * wall.width + sx) * 4); put(x, y, LIGHTER[h] || h); }
    rect(ox0 - 1, top, 1, bot - top + 1, T.joint); rect(ox1 + 1, top, 1, bot - top + 1, T.joint); // the course ends on the jambs
    for (let x = ox0 - 1 + brickOff; x <= ox1; x += brickLen) rect(x, top, 1, bot - top + 1, T.joint);
    rect(ox0 - 1, bot + 1, ox1 - ox0 + 3, 1, T.edge); // the edge under the course: the opening starts here
  }
  if (topJoint) rect(ox0 - 1, oy0 - 1, ox1 - ox0 + 3, 1, T.edge);
  if (bottomJoint) rect(ox0 - 1, oy1 + 1, ox1 - ox0 + 3, 1, T.edge);
  rect(ox0 - 1, oy0, 1, oy1 - oy0 + 1, T.edge); rect(ox1 + 1, oy0, 1, oy1 - oy0 + 1, T.edge); // the opening's edge, in the wall's outline tone
  if (reveal) { // owner 2026-10-12: "the front gate is on the same level as the wall, it should be in the wall a bit" → the metal is set
    // `reveal` px back inside the recess: a margin of darkness between the stone edges and the rail / bars, the way the Raou reference
    // does it. (Painted cut faces — shadow bands top + left, a lit band right — were tried first and read as extra bars; owner: "weird bar".)
    if (!open) rect(ox0, oy0, ox1 - ox0 + 1, oy1 - oy0 + 1, T.recess);
    ox0 += reveal; ox1 -= reveal; oy0 += reveal;
  }
  if (open) { for (let y = OY0; y <= oy1; y++) for (let x = OX0; x <= OX1; x++) c.png.data[(y * W + x) * 4 + 3] = 0; } // raised: the door floor shows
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
  if (shade) { // depth by light (owner 2026-10-12): the recess lightens toward the floor; the lintel's shadow falls on the top rows of the
    // metal and the recess, the left jamb's shadow on the left columns — so the metal reads as behind the wall face, not on it
    const [rr, rg, rb] = rgb(T.recess), [lr, lg, lb] = rgb(T.recessLo);
    for (let y = OY0; y <= oy1; y++) for (let x = OX0; x <= OX1; x++) {
      const o = (y * W + x) * 4; if (!c.png.data[o + 3]) continue;
      const isRecess = c.png.data[o] === rr && c.png.data[o + 1] === rg && c.png.data[o + 2] === rb;
      if (isRecess) { const t = (y - OY0) / Math.max(1, oy1 - OY0); c.png.data[o] = Math.round(rr + (lr - rr) * t); c.png.data[o + 1] = Math.round(rg + (lg - rg) * t); c.png.data[o + 2] = Math.round(rb + (lb - rb) * t); }
      let f = 1;
      const dy = y - OY0; if (dy < shade.top) f *= shade.min + (1 - shade.min) * (dy / shade.top);
      const dx = x - OX0; if (dx < shade.left) f *= 0.65 + 0.35 * (dx / shade.left);
      if (f < 1) for (let k = 0; k < 3; k++) c.png.data[o + k] = Math.round(c.png.data[o + k] * f);
    }
  }
  // rows from dropFrom stand in the passage mouth, past the wall (GATE_DROP): only the bars continue there, the corridor floor
  // shows between them — no recess, no jamb lines (owner 2026-10-12: painted over the corridor they read as placed ON the wall)
  for (let y = dropFrom; y < H; y++) for (let x = 0; x < W; x++) { const onBar = !open && bars.some((bx) => x >= bx && x <= bx + 2); if (!onBar) c.png.data[(y * W + x) * 4 + 3] = 0; }
  return c;
}

for (const open of [false, true]) {
  const st = open ? 'open' : 'closed';
  save(`gate_top_${st}_01`, gate({ wallFile: 'art/gen/wall_top_01.png', wx: 32, wy: 0, W: 64, H: 24, ox0: 10, ox1: 53, oy0: 6, oy1: 23, lintel: { top: 2, bot: 4, brickLen: 22, brickOff: 22 }, crossAt: [16], open, reveal: 2, shade: { top: 5, left: 4, min: 0.62 } })); // set 2 px into the wall, lit as such (owner 2026-10-12)
  save(`gate_bottom_${st}_01`, gate({ wallFile: 'art/gen/wall_bottom_01.png', wx: 32, wy: 0, W: 64, H: 24, ox0: 10, ox1: 53, oy0: 6, oy1: 23, lintel: { top: 2, bot: 4, brickLen: 22, brickOff: 22 }, crossAt: [13], open, dropFrom: 16 })); // owner 2026-10-12: the bottom gate needs the stones on top too, and the same height as the top gate; past the wall only the bars continue → the same 3-row lintel course under the wall's edge
  save(`gate_left_${st}_01`, gate({ wallFile: 'art/gen/wall_left_01.png', wx: 0, wy: 28, W: 16, H: 64, ox0: 2, ox1: 12, oy0: 10, oy1: 53, topJoint: true, bottomJoint: true, crossAt: [26, 40], open }));
  save(`gate_right_${st}_01`, gate({ wallFile: 'art/gen/wall_right_01.png', wx: 0, wy: 28, W: 16, H: 64, ox0: 3, ox1: 13, oy0: 10, oy1: 53, topJoint: true, bottomJoint: true, crossAt: [26, 40], open }));
}
