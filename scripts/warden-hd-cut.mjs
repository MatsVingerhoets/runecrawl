// board-hd-08 item 3: the HD Warden (phase 3, levitating) from RD take 1 (PROMPTS row 99,
// art/gen/candidates/warden/warden-hd-take1-0.png, 96 × 104). RD drew the figure as asked but set it on a dark slab
// under the core (x 30–54, rows 83–95) — a plinth the floating Warden must not have. Only that slab is cleared; every
// other pixel is RD's. → art/gen/candidates/warden/warden-hd-take1-cut.png. node scripts/warden-hd-cut.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const IN = 'art/gen/candidates/warden/warden-hd-take1-0.png', OUT = 'art/gen/candidates/warden/warden-hd-take1-cut.png';
const SLAB = { x0: 30, x1: 54, y0: 83, y1: 95 };
const p = PNG.sync.read(fs.readFileSync(IN));
let cleared = 0;
for (let y = SLAB.y0; y <= SLAB.y1; y++)
  for (let x = SLAB.x0; x <= SLAB.x1; x++) { const i = (y * p.width + x) * 4; if (p.data[i + 3]) cleared++; p.data[i + 3] = 0; }
fs.writeFileSync(OUT, PNG.sync.write(p));
console.log(`${cleared} slab pixels cleared → ${OUT}`);
