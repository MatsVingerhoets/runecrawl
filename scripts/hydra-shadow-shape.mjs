// task-pool-04: Hydra's floor shadow shaped to its body (owner 2026-11-04: "can you match the shadow to hydras body?").
// Hydra stands at an angle: its back foot ends high on the left (columns 15–30, row 76), its front foot low in the
// middle (columns 38–50, row 87), and its tail lies on the floor to the right (its underside on rows 76–82). So the
// shadow is (1) a band under the body along the line from the back foot to the front foot, thickest in the middle, and
// (2) a contact shadow 2 rows under the tail's bottom edge; the floor under the belly and the tail's base is shaded too
// (owner's eye: lit floor there read as a gap). Prints per-row spans [y, x0, x1] for SHADOW_SHAPE (roomKit).
// Usage: node scripts/hydra-shadow-shape.mjs [art/gen/enemy_hydra_f00.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const s = PNG.sync.read(fs.readFileSync(process.argv[2] ?? 'art/gen/enemy_hydra_f00.png'));
const op = (x, y) => x >= 0 && x < s.width && y >= 0 && y < s.height && s.data[(y * s.width + x) * 4 + 3] > 127;
const cells = new Set();
const add = (x, y) => cells.add(`${x},${y}`);
const BACK = [22, 76], FRONT = [44, 87], X0 = 11, X1 = 52, MID = (X0 + X1) / 2, HALF = (X1 - X0) / 2;
for (let x = X0; x <= X1; x++) {
  const c = Math.min(88, BACK[1] + ((FRONT[1] - BACK[1]) / (FRONT[0] - BACK[0])) * (x - BACK[0]));
  const t = 1 + 3.2 * Math.sqrt(Math.max(0, 1 - ((x - MID) / HALF) ** 2));
  // under the belly (columns 24+) the shadow reaches up to the body (drawn under the sprite, so only floor pixels darken)
  for (let y = x >= 24 ? 69 : Math.round(c - t); y <= Math.round(c + t * 0.6); y++) add(x, y);
}
for (let x = 50; x <= 64; x++) for (let y = 74; y <= 84; y++) add(x, y); // the floor under the tail's base, up to the tail

for (let x = 50; x < s.width; x++) { // the tail on the floor: under its lowest edge below row 72
  let b = -1; for (let y = s.height - 1; y >= 72; y--) if (op(x, y)) { b = y; break; }
  if (b >= 0) for (let d = 1; d <= 2; d++) add(x, b + d);
}
const rows = new Map();
for (const k of cells) { const [x, y] = k.split(',').map(Number); (rows.get(y) ?? rows.set(y, []).get(y)).push(x); }
const spans = [];
for (const [y, xs] of [...rows].sort((a, b) => a[0] - b[0])) {
  xs.sort((a, b) => a - b);
  let a = xs[0], p = xs[0];
  for (const x of [...xs.slice(1), Infinity]) { if (x !== p + 1) { spans.push([y, a, p]); a = x; } p = x; }
}
console.log(JSON.stringify(spans));
