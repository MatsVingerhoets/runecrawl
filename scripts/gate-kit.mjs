// Gate kit ticket 1: closed tomb gates for the four doorways, authored on the kit palette (art/ROOM-KIT.md, Gates).
// Flat map symbol of a barred bronze/iron gate filling the door-piece footprint: two posts on the jambs, top and
// bottom rails, a middle rail, four bars with the floor showing between them, small bronze studs where rails
// meet bars, a few corrosion pits. Top 24×12, bottom 24×8, left/right 8×24 (authored; ×2 on screen).
// Usage: node scripts/gate-kit.mjs  → art/gen/gate_{top,bottom,left,right}_closed_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const C = { joint: '#2c1f10', pit: '#3b2f1f', iron: '#42321d', ironLight: '#614c2b', stud: '#8c7040', rust: '#6e4a2a' }; // warm dark iron, hue ≈ 34° like the floor, ~30 lum darker than it so the bars read against the floor between them
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (W, H) => {
  const png = new PNG({ width: W, height: H });
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  return { png, put, rect, W, H };
};
// tiny deterministic PRNG for the corrosion pits
const rnd = (seed) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

/** A gate spanning `span` px across the opening (the door width, 24) and `depth` px through the wall (12 or 8). Drawn "across" = span along x. */
function gate(span, depth, seed) {
  const c = canvas(span, depth);
  const { rect, put } = c;
  // posts on the jambs (2 px), outlined on the outer edge
  rect(0, 0, 2, depth, C.iron); rect(span - 2, 0, 2, depth, C.iron);
  rect(0, 0, 1, depth, C.joint); rect(span - 1, 0, 1, depth, C.joint);
  // rails: top and bottom (2 px: light row + body), a middle rail when there is room
  const rails = depth >= 12 ? [0, Math.floor(depth / 2) - 1, depth - 2] : [0, depth - 2];
  for (const y of rails) { rect(1, y, span - 2, 2, C.iron); rect(1, y, span - 2, 1, C.ironLight); }
  rect(1, depth - 1, span - 2, 1, C.joint); // shadow line under the bottom rail
  // four bars, 2 px wide, floor visible between them
  const bars = [4, 9, 14, 19].map((x) => x + Math.floor((span - 24) / 2));
  for (const x of bars) { rect(x, 0, 2, depth, C.iron); rect(x, 0, 1, depth, C.ironLight); }
  // bronze studs where rails cross bars (the Egyptian touch: small square bosses)
  for (const y of rails) for (const x of bars) put(x, y, C.stud);
  // corrosion: a few pits and rust flecks on the metal only
  const r = rnd(seed);
  for (let i = 0; i < Math.round((span * depth) / 40); i++) {
    const x = Math.floor(r() * span), y = Math.floor(r() * depth);
    const o = (y * span + x) * 4;
    if (c.png.data[o + 3] === 0) continue;
    put(x, y, r() < 0.5 ? C.pit : C.rust);
  }
  return c.png;
}
const rotate = (p) => { // 90° clockwise: (x, y) → (H-1-y, x)
  const o = new PNG({ width: p.height, height: p.width });
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) { const s = (y * p.width + x) * 4, d = (x * o.width + (p.height - 1 - y)) * 4; for (let k = 0; k < 4; k++) o.data[d + k] = p.data[s + k]; }
  return o;
};
const mirrorX = (p) => { const o = new PNG({ width: p.width, height: p.height }); for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) { const s = (y * p.width + x) * 4, d = (y * p.width + (p.width - 1 - x)) * 4; for (let k = 0; k < 4; k++) o.data[d + k] = p.data[s + k]; } return o; };


/**
 * v2 (owner, 2026-09-29: "heavy ancient Egyptian tomb portcullis"): a sandstone doorway frame 4 px wide on each
 * side (over the wall strip + the door jambs), a lintel row, and between the jambs five thick bars — each a light
 * bronze edge column beside a dark oxidised column — with one or two plain reinforcing crossbars. No grid, no
 * lattice, nothing on the frame but a single inset line as the Egyptian touch. `span` = frame + opening + frame.
 */
const M = { dark: '#33281a', mid: '#4a3a22', light: '#7a6238', stone: '#745c3a', stoneLight: '#896a3e', stoneLine: '#5f4828', joint: '#2c1f10', rust: '#6e4a2a' };
function portcullis(depth, seed) {
  const frame = 4, opening = 24, W = frame * 2 + opening;
  const c = canvas(W, depth);
  const { rect, put } = c;
  // sandstone jambs: block body, lit inner edge, joint line on the outer edge, one inset line as the only decoration
  for (const x0 of [0, W - frame]) {
    rect(x0, 0, frame, depth, M.stone);
    rect(x0 === 0 ? frame - 1 : x0, 0, 1, depth, M.stoneLight); // the edge facing the opening catches the light
    rect(x0 === 0 ? 0 : W - 1, 0, 1, depth, M.joint);
    rect(x0 === 0 ? 1 : W - 2, 1, 1, depth - 2, M.stoneLine); // inset line (subtle Egyptian geometry)
  }
  rect(0, 0, W, 1, M.stoneLight); // lintel row the gate hangs from
  rect(frame, 1, opening, 1, M.joint); // shadow under the lintel, across the opening
  // five thick bars (3 px: one light bronze edge column, two dark oxidised columns), 2 px of floor between them
  const bars = [0, 5, 10, 15, 20].map((x) => frame + x);
  for (const x of bars) { rect(x, 1, 3, depth - 1, M.dark); rect(x, 1, 1, depth - 1, M.light); }
  // plain reinforcing crossbars over the bars: two on a deep gate, one on a shallow one; mid over dark, no highlight
  const cross = depth >= 12 ? [3, depth - 4] : [Math.floor(depth / 2) - 1];
  for (const y of cross) { rect(frame, y, opening - 1, 2, M.dark); rect(frame, y, opening - 1, 1, M.mid); }
  // a little oxidation on the metal
  const r = rnd(seed);
  for (let i = 0; i < 4; i++) { const x = bars[Math.floor(r() * bars.length)] + 1 + Math.floor(r() * 2), y = 2 + Math.floor(r() * (depth - 3)); put(x, y, M.rust); }
  return c.png;
}

const top = portcullis(12, 21); // v2, 32×12 (frame 4 + opening 24 + frame 4); the other three stay v1 until the top gate is approved
const bottom = gate(24, 8, 12);
const left = rotate(gate(24, 8, 13)); // 8 × 24: bars run across the side opening
const right = mirrorX(left);
for (const [name, png] of [['gate_top_closed_01', top], ['gate_bottom_closed_01', bottom], ['gate_left_closed_01', left], ['gate_right_closed_01', right]]) {
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png));
  console.log('wrote', name, png.width, png.height);
}
