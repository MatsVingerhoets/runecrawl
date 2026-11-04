// task-pool-04: Hydra's floor shadow (owner 2026-11-04). It stands at an angle — back foot high on the left (columns 15–30,
// row 76), front foot low in the middle (columns 38–50, row 87), the tail on the floor to the right (rows 76–82) — so one
// flat oval missed the back foot, and a band traced along the body was "too direct". Owner: "make it like the circle but
// more fitting so oval or circle shapes on to eachother" → the union of soft ovals (the same row profile as groundShadow's
// ellipse), one under each part that touches the floor. Prints per-row spans [y, x0, x1] for SHADOW_SHAPE (roomKit).
// Usage: node scripts/hydra-shadow-shape.mjs
const OVALS = [ // [cx, cy, rx, ry] in sprite pixels
  [22, 76, 11, 3], // the back foot
  [34, 80, 17, 5], // the belly
  [44, 87, 10, 3], // the front foot
  [64, 82, 14, 3], // the tail on the floor
];
const rows = new Map();
for (const [cx, cy, rx, ry] of OVALS) for (let dy = -ry; dy <= ry; dy++) {
  const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
  if (half <= 0) continue;
  const y = cy + dy, [a, b] = rows.get(y) ?? [Infinity, -Infinity];
  rows.set(y, [Math.min(a, cx - half), Math.max(b, cx + half - 1)]); // the ovals overlap, so one span per row
}
console.log(JSON.stringify([...rows].sort((p, q) => p[0] - q[0]).map(([y, [a, b]]) => [y, a, b])));
