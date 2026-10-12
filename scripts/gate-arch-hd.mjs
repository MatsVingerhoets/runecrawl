// Gate kit HD v7 — square gates cut into the wall (board-hd-04; owner 2026-10-12, after the Raou reference
// client/public/art/ref/gates-raou-front-arches.png: "make them square instead of arched … it needs to look like it was meant to be there").
// The gate is architecture, not a prop: a ring of the wall's own stones (one shade lighter, cut into the front face with a
// dark line), a near-black recess inside it, and a fine lattice (rails + thin bars with lit heads) in front of the recess.
// Nothing reaches past the wall footprint; the sill rows of the door piece stay visible under the lattice.
// Tones: all from the wall stone hd_wall_stone_a.png (+ the carved band): no bronze, no verdigris — contrast comes from the recess.
//   gate_top_closed_01 64×24 at (DOOR_X-8, 0): door region x 8–55; ring x 6–57, recess x 10–53; sill rows 22–23 untouched.
// Usage: node scripts/gate-arch-hd.mjs → art/gen/gate_top_closed_01.png (other pieces follow after the owner's verdict)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const V = process.env.GATE_VARIANT || 'c'; // c = bars only (reads as a gate at 1×); b = Raou lattice with two thin rails (read as a grate at 1×); a = heavy rails (rejected)
const [RAIL_FIRST, RAIL_PITCH, BAR_PITCH] = { b: [4, 5, 4], c: [7, 99, 5] }[V]; // c = one crossbar; b = two rails (the Raou lattice)
const T = {
  recess: '#2c2016', // near-black wall tone — the darkness is the barrier
  cut: '#3d2c1e',    // the line that cuts the ring into the wall face
  joint: '#593f2b',  // mortar joints between the arch stones
  stone: '#8c6444',  // arch stones, one shade lighter than the wall (#825c3f)
  stoneLit: '#966b49', // keystone + lit stone edges
  stoneDk: '#77553a',  // stone shade toward the recess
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

// The arched version (v7a) was rejected by the owner the same day ("make them square") — it lives in git history (1a4e1c9).
/**
 * v7b — SQUARE gate (owner 2026-10-12: "make them square instead of arched … it needs to look like it was meant to be there").
 * The piece STARTS as the band's own pixels under the gate footprint (wall_top_01 cols 32–95: the gate sits at cell x 48,
 * the band at x 16), so the 8-px margins are pixel-identical to the wall and the jambs are the band's blocks continuing
 * to the opening. Into that the opening is cut: a long lintel stone under the ledge (its face tiled from the band's own
 * block face), a joint line along its underside and down both jamb faces, the recess, the lattice. Nothing is outlined.
 */
function squareGateOnBand({ bandFile, bandX, W, H, ix0, ix1, lintelTop, lintelBot, floor, open = false, brickLen = 0, brickOff = 0, header = false }) {
  const band = PNG.sync.read(fs.readFileSync(bandFile));
  const c = canvas(W, H); const { put, rect } = c;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((y) * band.width + bandX + x) * 4; if (band.data[i + 3]) put(x, y, '#' + [0, 1, 2].map((k) => band.data[i + k].toString(16).padStart(2, '0')).join('')); }
  // lintel: one long stone from the ledge down to lintelBot, its face tiled from a plain stretch of the band's block face
  const faceX0 = bandX + 2, faceW = 18; // cols 34–51 of the band: block face without a joint
  for (let y = lintelTop; y <= lintelBot; y++) for (let x = ix0 - 1; x <= ix1 + 1; x++) { const sx = faceX0 + ((x - ix0 + 7) % faceW); const i = (y * band.width + sx) * 4; put(x, y, '#' + [0, 1, 2].map((k) => band.data[i + k].toString(16).padStart(2, '0')).join('')); }
  rect(ix0 - 1, lintelTop, 1, lintelBot - lintelTop + 1, T.joint); rect(ix1 + 1, lintelTop, 1, lintelBot - lintelTop + 1, T.joint); // the lintel's ends rest on the jambs
  if (brickLen) for (let x = ix0 - 1 + brickOff; x <= ix1; x += brickLen) rect(x, lintelTop, 1, lintelBot - lintelTop + 1, T.joint); // owner 2026-10-12: the lintel is a course of stone bricks like the wall, not one bar
  rect(ix0 - 1, lintelBot + 1, ix1 - ix0 + 3, 1, T.joint); // the joint under the lintel
  // the opening: jamb faces (a joint-tone line, the stone edge catching light) around the recess
  rect(ix0 - 1, lintelBot + 2, 1, floor - lintelBot - 2, T.joint); rect(ix1 + 1, lintelBot + 2, 1, floor - lintelBot - 2, T.joint);
  rect(ix0, lintelBot + 2, ix1 - ix0 + 1, floor - lintelBot - 2, T.recess);
  // rows below `floor` (if any) stay transparent — none since 2026-10-12, the door sill under the bars read as a stray bar
  for (let y = floor; y < H; y++) for (let x = ix0 - 1; x <= ix1 + 1; x++) c.png.data[(y * W + x) * 4 + 3] = 0;
  // lattice
  let top = lintelBot + 2;
  if (header) { // owner 2026-10-12: the lintel must belong with the gate → a bronze header rail bolted under the stone, the bars hang from it
    rect(ix0 - 1, top, ix1 - ix0 + 3, 1, T.rail); rect(ix0 - 1, top + 1, ix1 - ix0 + 3, 1, T.railDk); // rail body + shadow, 1 px over each jamb face (the brackets)
    put(ix0 - 1, top + 2, T.railDk); put(ix1 + 1, top + 2, T.railDk); // bracket feet down the jamb faces
    top += 2;
  }
  const rails = []; for (let y = top + RAIL_FIRST; y < floor - 1; y += RAIL_PITCH) rails.push(y);
  const bars = []; for (let x = ix0 + 1; x + 2 <= ix1; x += BAR_PITCH) bars.push(x);
  const barAt = (x, y0, h) => { rect(x, y0, 1, h, T.barLit); rect(x + 1, y0, 1, h, T.bar); rect(x + 2, y0, 1, h, T.barDk); }; // a 3-px shaded bronze bar: lit edge, body, shadow
  if (!open) {
    for (const x of bars) { barAt(x, top, floor - top); }
    // wear: a tarnish streak on the lit edge of most bars, grime where the bars meet the sill, a few patina spots
    for (const x of bars) {
      if (rnd() < 0.7) { const y0 = top + 1 + Math.floor(rnd() * (floor - top - 5)), h = 2 + Math.floor(rnd() * 3); rect(x, y0, 1, h, T.tarnish); }
      rnd(); // (grime at the bar feet removed — owner 2026-10-12: the bars run to the floor, only the discolouring stays; the draw keeps the seed sequence)
      if (rnd() < 0.35) { const y = top + 2 + Math.floor(rnd() * (floor - top - 4)); put(x + 1, y, T.patina); if (rnd() < 0.5) put(x + 1, y + 1, T.patinaDk); }
    }
    for (const y of rails) { rect(ix0, y, ix1 - ix0 + 1, 1, T.rail); rect(ix0, y + 1, ix1 - ix0 + 1, 1, T.railDk); bars.forEach((x, i) => { if (i % 2 === 0) put(x + 1, y, T.head); }); for (let k = 0; k < 3; k++) { const x = ix0 + 2 + Math.floor(rnd() * (ix1 - ix0 - 4)); rect(x, y, 2, 1, T.tarnish); } }
    bars.forEach((x, i) => { if (i % 2 === 1) put(x + 1, header ? top - 2 : top, T.head); }); // rivet heads on the header rail (or lit heads under the lintel without one)
  } else {
    for (const x of bars) { barAt(x, top, 2); }
  }
  return c;
}

const top = squareGateOnBand({ bandFile: 'art/gen/wall_top_01.png', bandX: 32, W: 64, H: 24, ix0: 10, ix1: 53, lintelTop: 2, lintelBot: 4, floor: 24, brickLen: 22, brickOff: 22, header: true }); // floor = the piece bottom: the bars meet the room floor, no sill line under them (owner 2026-10-12) // 3-row lintel of two wall-sized blocks under the ledge (owner: smaller top bar, bricks like the wall; 11-px bricks read as a broken row)
save('gate_top_closed_01', top);
