// Gate kit HD v7 — the Raou arch (board-hd-04; owner 2026-10-12: "i want the gates to look more like this",
// client/public/art/ref/gates-raou-front-arches.png, "you can add the top stone of the gates as well").
// The gate is architecture, not a prop: a ring of the wall's own stones (one shade lighter, cut into the front face with a
// dark line), a near-black recess inside it, and a fine lattice (rails + thin bars with lit heads) in front of the recess.
// Nothing reaches past the wall footprint; the sill rows of the door piece stay visible under the lattice.
// Tones: all from the wall stone hd_wall_stone_a.png (+ the carved band): no bronze, no verdigris — contrast comes from the recess.
//   gate_top_closed_01 64×24 at (DOOR_X-8, 0): door region x 8–55; ring x 6–57, recess x 10–53; sill rows 22–23 untouched.
// Usage: node scripts/gate-arch-hd.mjs → art/gen/gate_top_closed_01.png (other pieces follow after the owner's verdict)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const T = {
  recess: '#2c2016', // near-black wall tone — the darkness is the barrier
  cut: '#3d2c1e',    // the line that cuts the ring into the wall face
  joint: '#593f2b',  // mortar joints between the arch stones
  stone: '#8c6444',  // arch stones, one shade lighter than the wall (#825c3f)
  stoneLit: '#966b49', // keystone + lit stone edges
  stoneDk: '#77553a',  // stone shade toward the recess
  rail: '#77553a',   // lattice rails
  railDk: '#4b3524', // shadow line under each rail
  bar: '#634630',    // thin vertical bars
  head: '#966b49',   // lit bar head under each rail (the Raou sparkle)
};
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
 * A segmental arch gate hanging from the top of a front face.
 * opening: inner x range [ix0, ix1], inner crown row `crown` at the centre, springing row `spring` at the sides, bottom row `floor`
 * (exclusive: the sill below stays). ring = stone thickness around the opening.
 */
function archGate(c, { ix0, ix1, crown, spring, floor, ring, open = false }) {
  const { put, rect } = c;
  const xc = (ix0 + ix1) / 2, half = (ix1 - ix0) / 2;
  const rise = spring - crown; const R = (half * half + rise * rise) / (2 * rise);
  const inner = (x) => { const d = Math.abs(x - xc); if (d > half) return spring; return Math.round(crown + (R - Math.sqrt(R * R - d * d))); };
  const outer = (x) => { // the ring's outer edge: the inner arc lifted by `ring`, continued down the jambs
    const d = Math.abs(x - xc); const r2 = half + ring; if (d > r2) return spring + ring; const R2 = R + ring; return Math.round(crown - ring + (R2 - Math.sqrt(R2 * R2 - d * d)));
  };
  // 1) the ring: stones from the outer arc to the inner arc, and the jambs down to the floor
  for (let x = ix0 - ring; x <= ix1 + ring; x++) {
    const yi = (x >= ix0 && x <= ix1) ? inner(x) : floor; // over the opening the ring stops at the inner arc; beside it, the jamb runs to the floor
    for (let y = Math.max(0, outer(x)); y < yi; y++) put(x, y, T.stone);
  }
  // 2) the cut line: 1 px of dark outline just outside the ring (into the wall face), and the shade line toward the recess
  for (let x = ix0 - ring - 1; x <= ix1 + ring + 1; x++) {
    const yo = outer(x) - 1; if (yo >= 0 && (x < ix0 - ring || x > ix1 + ring || true)) { const yTop = Math.max(0, outer(Math.min(Math.max(x, ix0 - ring), ix1 + ring)) - 1); if (x < ix0 - ring || x > ix1 + ring) { for (let y = yTop; y < floor; y++) put(x, y, T.cut); } else put(x, yTop, T.cut); }
  }
  for (let x = ix0; x <= ix1; x++) put(x, inner(x) - 1, T.stoneDk); // the underside of the arch, in shade
  rect(ix0 - 1, spring, 1, floor - spring, T.stoneDk); rect(ix1 + 1, spring, 1, floor - spring, T.stoneDk); // jamb faces toward the recess
  // 3) joints: voussoirs along the arc, courses down the jambs; a lighter keystone
  const vous = 7; // px between radial joints along the arc
  for (let x = ix0 - ring; x <= ix1 + ring; x++) {
    const d = x - xc; if (Math.round(d) % vous === 0 && Math.abs(d) > 3) for (let y = Math.max(0, outer(x)); y < Math.min(inner(x), spring); y++) put(x, y, T.joint);
  }
  for (let y = spring + 5; y < floor; y += 6) { rect(ix0 - ring, y, ring, 1, T.joint); rect(ix1 + 1, y, ring, 1, T.joint); }
  for (let x = Math.round(xc) - 3; x <= Math.round(xc) + 3; x++) for (let y = Math.max(0, outer(x)); y < inner(x) - 1; y++) put(x, y, T.stoneLit); // keystone
  put(Math.round(xc) - 4, 0, T.joint); put(Math.round(xc) + 4, 0, T.joint);
  for (let x = ix0 - ring; x <= ix1 + ring; x += 2) if (outer(x) >= 0 && outer(x) < spring - 1 && Math.round(x - xc) % vous !== 0) put(x, outer(x), T.stoneLit); // lit top edge of the stones
  // 4) the recess
  for (let x = ix0; x <= ix1; x++) for (let y = inner(x); y < floor; y++) put(x, y, T.recess);
  // 5) the lattice: rails every 4 rows, thin bars every 3 px, a lit head under each rail; open = only the heads under the arch
  const rails = []; for (let y = spring + 1; y < floor - 1; y += 4) rails.push(y);
  const bars = []; for (let x = ix0 + 2; x <= ix1 - 1; x += 3) bars.push(x);
  if (!open) {
    for (const x of bars) for (let y = inner(x) + 1; y < floor; y++) put(x, y, T.bar);
    for (const y of rails) { rect(ix0, y, ix1 - ix0 + 1, 1, T.rail); rect(ix0, y + 1, ix1 - ix0 + 1, 1, T.railDk); for (const x of bars) put(x, y + 2, T.head); }
    for (const x of bars) put(x, inner(x) + 1, T.head); // heads under the arch
  } else {
    for (const x of bars) { put(x, inner(x) + 1, T.head); put(x, inner(x) + 2, T.bar); }
  }
  // 6) wear: a chipped joint and a crack in the left jamb
  put(ix0 - ring, spring + 8, T.joint); put(ix0 - ring + 1, spring + 9, T.joint); put(ix1 + ring, spring + 2, T.cut);
}

const top = canvas(64, 24);
archGate(top, { ix0: 10, ix1: 53, crown: 4, spring: 9, floor: 22, ring: 4 });
save('gate_top_closed_01', top);
