// Gate kit ticket 1 (v3, owner 2026-09-29): heavy ancient tomb portcullises for the four doorways, authored on the kit
// palette plus a desaturated iron set so the metal reads as metal, not stone or wood (art/ROOM-KIT.md, Gates).
// Construction: a 4-px sandstone frame on both sides of the opening (over the wall strip + door jambs, lit edge facing
// the opening, one inset line), a lintel, then thick vertical bars of dark oxidised iron with a slightly lighter
// edge column, 1–2 plain reinforcement bars with a muted bronze top row, two rust flecks. Top 32×12, bottom 32×8,
// sides 8×32 (bars run along the doorway so a side gate is a barred block, never a ladder). ×2 on screen.
// Open variants (gate-kit-02): the same gate raised into its lintel — frame, lintel and the bar tips only.
// Usage: node scripts/gate-kit.mjs  → art/gen/gate_{top,bottom,left,right}_{closed,open}_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const M = {
  stone: '#745c3a', stoneLight: '#896a3e', stoneLine: '#5f4828', joint: '#2c1f10',
  ironDark: '#26211c', iron: '#3a332b', ironEdge: '#4a4236', bronze: '#6b5d3e', rust: '#4e3a2a', // desaturated charcoal-brown metal, muted bronze highlight
  passage: '#5c4527', passageShade: '#48351e', castShadow: '#352615', // the recessed opening behind a raised gate (floor-set tones, darker than the room floor)
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (W, H) => {
  const png = new PNG({ width: W, height: H });
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  return { png, put, rect, W, H };
};
const rnd = (seed) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const FRAME = 4, OPEN = 24;

/** Top / bottom gate: frame | 24-px opening | frame across x; `depth` rows through the wall (12 top, 8 bottom). */
function gateAcross(depth, seed, raised = false) {
  const W = FRAME * 2 + OPEN;
  const { png, rect, put } = canvas(W, depth);
  for (const x0 of [0, W - FRAME]) { // sandstone jambs
    rect(x0, 0, FRAME, depth, M.stone);
    rect(x0 === 0 ? FRAME - 1 : x0, 0, 1, depth, M.stoneLight);
    rect(x0 === 0 ? 0 : W - 1, 0, 1, depth, M.joint);
    rect(x0 === 0 ? 1 : W - 2, 1, 1, depth - 2, M.stoneLine);
  }
  rect(0, 0, W, 1, M.stoneLight); // lintel
  rect(FRAME, 1, OPEN, 1, M.joint); // shadow under the lintel
  const bars = [0, 5, 10, 15, 20].map((x) => FRAME + x); // five 3-px bars, 2 px of floor between
  const barH = raised ? (depth >= 12 ? 3 : 2) : depth - 1; // raised: only the bar tips hang below the lintel
  if (raised) { // the open passage: a recessed, slightly darker opening with the lifted gate's shadow across it
    rect(FRAME, 1, OPEN, depth - 1, M.passage);
    rect(FRAME, barH + 1, OPEN, 2, M.passageShade);
    rect(FRAME, barH + 1, OPEN, 1, M.castShadow);
  }
  for (const x of bars) { rect(x, 1, 3, barH, M.ironDark); rect(x, 1, 1, barH, M.ironEdge); }
  if (raised) { rect(FRAME, 1, OPEN - 1, 1, M.iron); for (const x of bars) { put(x + 1, barH, M.bronze); put(x + 2, barH, M.bronze); } } // reinforcement bar in the lintel slot; lit bronze tips against the shadowed opening
  const cross = raised ? [] : depth >= 12 ? [3, depth - 4] : [Math.floor(depth / 2) - 1];
  for (const y of cross) { rect(FRAME, y, OPEN - 1, 2, M.iron); rect(FRAME, y, OPEN - 1, 1, M.bronze); }
  const r = rnd(seed);
  if (!raised) for (let i = 0; i < 2; i++) put(bars[Math.floor(r() * bars.length)] + 1 + Math.floor(r() * 2), 2 + Math.floor(r() * (depth - 3)), M.rust);
  return png;
}

/** Side gate: frame above | 24-px opening | frame below along y; 8 px through the wall. Bars run along the doorway. */
function gateAlong(seed, raised = false) {
  const H = FRAME * 2 + OPEN, W = 8;
  const { png, rect, put } = canvas(W, H);
  for (const y0 of [0, H - FRAME]) { // sandstone frame blocks above and below the opening
    rect(0, y0, W, FRAME, M.stone);
    rect(0, y0 === 0 ? FRAME - 1 : y0, W, 1, M.stoneLight);
    rect(0, y0 === 0 ? 0 : H - 1, W, 1, M.joint);
    rect(1, y0 === 0 ? 1 : H - 2, W - 2, 1, M.stoneLine);
  }
  rect(0, FRAME, W, 1, M.joint); // shadow line where the gate meets the upper frame
  const bars = [0, 3, 6]; // three 2-px bars along the opening, 1 px of floor between
  const barH = raised ? 3 : OPEN - 1; // raised: drawn up into the upper frame, only the tips show
  if (raised) { // recessed opening + the lifted gate's shadow
    rect(0, FRAME + 1, W, OPEN - 1, M.passage);
    rect(0, FRAME + barH + 1, W, 2, M.passageShade);
    rect(0, FRAME + barH + 1, W, 1, M.castShadow);
  }
  for (const x of bars) { rect(x, FRAME + 1, 2, barH, M.ironDark); rect(x, FRAME + 1, 1, barH, M.ironEdge); }
  if (raised) { rect(0, FRAME + 1, W, 1, M.iron); for (const x of bars) { put(x, FRAME + barH, M.bronze); put(x + 1, FRAME + barH, M.bronze); } }
  else {
    for (const y of [FRAME + 6, FRAME + 16]) { rect(0, y, W, 2, M.iron); rect(0, y, W, 1, M.bronze); } // two reinforcement bars
    const r = rnd(seed);
    for (let i = 0; i < 2; i++) put(1 + Math.floor(r() * 6), FRAME + 2 + Math.floor(r() * (OPEN - 4)), M.rust);
  }
  return png;
}
const mirrorX = (p) => { const o = new PNG({ width: p.width, height: p.height }); for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) { const s = (y * p.width + x) * 4, d = (y * p.width + (p.width - 1 - x)) * 4; for (let k = 0; k < 4; k++) o.data[d + k] = p.data[s + k]; } return o; };

const out = {
  gate_top_closed_01: gateAcross(12, 31), gate_bottom_closed_01: gateAcross(8, 32), gate_left_closed_01: gateAlong(33),
  gate_top_open_01: gateAcross(12, 31, true), gate_bottom_open_01: gateAcross(8, 32, true), gate_left_open_01: gateAlong(33, true), // gate-kit-02: raised
};
out.gate_right_closed_01 = mirrorX(out.gate_left_closed_01);
out.gate_right_open_01 = mirrorX(out.gate_left_open_01);
for (const [name, png] of Object.entries(out)) { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log('wrote', name, png.width, png.height); }
