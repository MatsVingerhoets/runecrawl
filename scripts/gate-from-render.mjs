// Round 6 (doorway-west-01, owner 2026-10-13: "you dont need to downscale … its fine to have detailed gates. it needs to
// follow the pixelart feeling of the rest of the board"): the gate pieces are CUT straight out of the owner's RD render
// (~/.claude-state/uploads/paste-20261013-215026-f353ccea.png). The render is pixel art shown at ~7 screen px per drawn
// pixel (its room is 159 drawn px wide vs our 160-px cell, so it is at the board's density); this script measures that
// grid and lifts every drawn pixel once — nothing redrawn, nothing reduced, no recolour (memory: RD output is final).
//   gate_north_01  — the closed north gate: wooden lintel + barred leaf with hinges and lock, between the corridor's pillars
//   gate_leaf_01   — the leaf alone (the lintel cut off): the closed state of a side doorway, standing upright across the
//                    corridor mouth (frontal convention, like the render's own upright side panels)
//   panel_west_01 / panel_east_01 — the plank panels standing inside the room at the side thresholds (the housings)
// Usage: node scripts/gate-from-render.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('/home/developer/.claude-state/uploads/paste-20261013-215026-f353ccea.png'));
const get = (x, y) => { const o = (y * src.width + x) * 4; return [src.data[o], src.data[o + 1], src.data[o + 2]]; };

/** Measure the drawn-pixel grid (period + phase) along one axis from colour-change positions in a region. */
function grid(axis, a0, a1, b0, b1) {
  const changes = [];
  for (let b = b0; b < b1; b += 3) for (let a = a0 + 1; a < a1; a++) {
    const p = axis === 'x' ? get(a, b) : get(b, a), q = axis === 'x' ? get(a - 1, b) : get(b, a - 1);
    if (p.join() !== q.join()) changes.push(a);
  }
  let best = { p: 6.36, phase: 0, score: -1 };
  for (let p = 6.0; p <= 7.0; p += 0.005) {
    let re = 0, im = 0;
    for (const c of changes) { re += Math.cos(2 * Math.PI * c / p); im += Math.sin(2 * Math.PI * c / p); }
    const score = Math.hypot(re, im);
    if (score > best.score) best = { p, phase: Math.atan2(im, re) / (2 * Math.PI) * p, score };
  }
  return best;
}
const gx = grid('x', 800, 1350, 60, 420), gy = grid('y', 60, 420, 800, 1350);
console.log('grid x', gx.p.toFixed(3), 'phase', gx.phase.toFixed(2), '| y', gy.p.toFixed(3), 'phase', gy.phase.toFixed(2));
// drawn-pixel k along an axis spans [phase + k·p, phase + (k+1)·p); sample its centre
const cx = (k) => Math.round(gx.phase + (k + 0.5) * gx.p), cy = (k) => Math.round(gy.phase + (k + 0.5) * gy.p);
const kx = (sx) => Math.floor((sx - gx.phase) / gx.p), ky = (sy) => Math.floor((sy - gy.phase) / gy.p);

function cut(name, sx0, sy0, sx1, sy1) { // screen rect → drawn pixels
  const k0 = kx(sx0), k1 = kx(sx1), l0 = ky(sy0), l1 = ky(sy1);
  const out = new PNG({ width: k1 - k0, height: l1 - l0 });
  for (let l = l0; l < l1; l++) for (let k = k0; k < k1; k++) { const [r, g, b] = get(cx(k), cy(l)); const o = ((l - l0) * out.width + (k - k0)) * 4; out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255; }
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log(name, out.width, out.height);
  return out;
}
// the north gate: lintel (y ≈ 88–150) + leaf (≈ 150–400) between the pillars (x ≈ 935–1195)
cut('gate_north_01', 935, 88, 1195, 400);
cut('gate_leaf_01', 935, 150, 1195, 400);
// the side panels (x ≈ 578–655 / 1480–1557, y ≈ 497–893), each with its shadow gap on the wall side
cut('panel_west_01', 578, 497, 655, 893);
cut('panel_east_01', 1480, 497, 1557, 893);
