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

// --- round 7 (owner: top-down, a closed side door shows only its top part; open = the leaf swung out into the room)
// gate_top_01: the gate's lintel = the top part of the closed door; gate_top_side_01: the same beam turned for a side
// doorway (orientation only, no redraw). gate_open_south_01: the render's swung-open south leaf, cut with its own outline
// as the mask (largest wood/iron/outline component, holes filled, 1-px mortar tendrils opened away) — the floor around
// it is transparent so OUR floor shows; gate_open_west_01 / _east_01 = the same leaf turned for the side doorways.
const rot = (png, cw) => { const o = new PNG({ width: png.height, height: png.width }); for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) { const s = (y * png.width + x) * 4; const [dx, dy] = cw ? [png.height - 1 - y, x] : [y, png.width - 1 - x]; o.data.set(png.data.subarray(s, s + 4), (dy * o.width + dx) * 4); } return o; };
const saveP = (name, png) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };
{
  const gate = PNG.sync.read(fs.readFileSync('art/gen/gate_north_01.png'));
  const top = new PNG({ width: gate.width, height: 10 });
  top.data.set(gate.data.subarray(0, gate.width * 10 * 4));
  saveP('gate_top_01', top);
  saveP('gate_top_side_01', rot(top, true)); // 10 × 41, the beam running along a side wall
}
{
  // the leaf's lit wood (r − b ≥ 56, lum ≥ 80) marks its rails and posts; the floor has none of it, the south wall's
  // sandstone does — so the pillar / wall-band corner of the crop is excluded — and the leaf's convex hull (+1 px for
  // its dark outline) is the mask. Inside the hull the render's own pixels stay (the floor seen between the bars is the
  // render's, like the gate's).
  const leaf = cut('gate_open_south_raw', 915, 840, 1200, 1270);
  const W = leaf.width, H = leaf.height, px = (x, y) => { const o = (y * W + x) * 4; return [leaf.data[o], leaf.data[o + 1], leaf.data[o + 2]]; };
  const pts = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [r, g, b] = px(x, y); if (r - b >= 56 && (r + g + b) / 3 >= 80 && x >= 4 && !(y > 57 && x < 12)) pts.push([x, y]); }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [], upper = [];
  for (const p of pts) { while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop(); lower.push(p); }
  for (const p of [...pts].reverse()) { while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop(); upper.push(p); }
  const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  const inside = (x, y) => { let ok = true; for (let i = 0; i < hull.length; i++) { const a = hull[i], b = hull[(i + 1) % hull.length]; if (cross(a, b, [x, y]) < 0) ok = false; } return ok; };
  let m = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = inside(x, y) ? 1 : 0;
  const dilate = (mask) => mask.map((v, i) => { if (v) return 1; const x = i % W, y = (i / W) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < H && mask[ny * W + nx]) return 1; } return 0; });
  m = dilate(m);
  let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let i = 0; i < W * H; i++) if (m[i]) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const out = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!m[y * W + x]) continue; const s = (y * W + x) * 4, d = ((y - y0) * out.width + (x - x0)) * 4; out.data.set(leaf.data.subarray(s, s + 3), d); out.data[d + 3] = 255; }
  fs.unlinkSync('art/gen/gate_open_south_raw.png');
  saveP('gate_open_south_01', out);
  saveP('gate_open_west_01', rot(out, true)); // hinge (the leaf's bottom-left) → top-left: hung on the west doorway's north jamb, swung into the room
  saveP('gate_open_east_01', rot(out, false)); // hinge → bottom-right: hung on the east doorway's south jamb
}

// --- north: the south leaf turned around (hinge → top-right: hung on the north doorway's east jamb, swung down into the room)
{
  const south = PNG.sync.read(fs.readFileSync('art/gen/gate_open_south_01.png'));
  saveP('gate_open_north_01', rot(rot(south, true), true));
}
