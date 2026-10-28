// board-hd-08 item 3 (owner 2026-10-28: "try to hand fix it first"): RD take 2 of the HD Warden (PROMPTS row 100,
// art/gen/candidates/warden/warden-hd-take2-0.png, 96 × 96) is cut by the canvas: the headdress top (row 0) and the left
// fist (column 0, rows 40–86) run into the edge with no outline. The canvas grows (PAD_L left, PAD_T top, empty rows
// below the figure dropped) and only the cut edges are closed with the sprite's own colours — no RD pixel changes:
//  - top: one more row of the headdress's vertical bands (each column repeats its row-0 colour), an outline above it
//    with rounded corners, and a small gold spike in the middle (the P3 Warden has one; the cut took it);
//  - left: the fist bulges one pixel out (each row repeats its column-0 colour) behind a new outline, rounded at both ends.
// → art/gen/candidates/warden/warden-hd-take2-fix.png. node scripts/warden-hd-fix.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const IN = 'art/gen/candidates/warden/warden-hd-take2-0.png', OUT = 'art/gen/candidates/warden/warden-hd-take2-fix.png';
const src = PNG.sync.read(fs.readFileSync(IN));
const PAD_L = 2, PAD_T = 5, H_SRC = 89; // rows 89–95 of the take are empty
const W = src.width + PAD_L, H = H_SRC + PAD_T;
const out = new PNG({ width: W, height: H });
const OUTLINE = [4, 3, 2, 255], GOLD = [216, 170, 50, 255], GOLD_DARK = [184, 133, 33, 255];
const get = (x, y) => { const i = (y * src.width + x) * 4; return [...src.data.slice(i, i + 4)]; };
const opaque = (c) => c[3] > 127;
const isOutline = (c) => c[0] + c[1] + c[2] < 12;
const set = (x, y, c) => out.data.set(c, (y * W + x) * 4); // out coordinates
for (let y = 0; y < H_SRC; y++) for (let x = 0; x < src.width; x++) set(x + PAD_L, y + PAD_T, get(x, y));

// top: the headdress columns that reach row 0 with material (not outline)
const top = [];
for (let x = 0; x < src.width; x++) { const c = get(x, 0); if (opaque(c) && !isOutline(c)) top.push(x); }
const t0 = top[0], t1 = top[top.length - 1], ty = PAD_T; // row 0 of the take sits at out row PAD_T
for (let x = t0; x <= t1; x++) set(x + PAD_L, ty - 1, get(x, 0)); // one more band row
for (let x = t0 + 1; x <= t1 - 1; x++) set(x + PAD_L, ty - 2, OUTLINE); // outline above, corners rounded
set(t0 + PAD_L, ty - 1, OUTLINE); set(t1 + PAD_L, ty - 1, OUTLINE);
const mid = Math.round((t0 + t1) / 2) + PAD_L; // the spike: 2 wide, 2 tall + a 1-px tip, outlined
for (const [dx, dy, c] of [[-1, -3, GOLD], [0, -3, GOLD_DARK], [-1, -4, GOLD], [0, -4, GOLD_DARK], [0, -5, GOLD]]) set(mid + dx, ty + dy, c);
for (const [dx, dy] of [[-2, -3], [1, -3], [-2, -4], [1, -4], [-1, -5], [1, -5]]) set(mid + dx, ty + dy, OUTLINE);
set(mid - 1, ty - 2, GOLD); set(mid, ty - 2, GOLD_DARK); // the spike's foot opens into the band row

// left: rows whose column 0 is cut material
const cut = [];
for (let y = 0; y < H_SRC; y++) { const c = get(0, y); if (opaque(c) && !isOutline(c)) cut.push(y); }
const runs = []; // contiguous runs of cut rows
for (const y of cut) { const r = runs[runs.length - 1]; if (r && y <= r[1] + 2) r[1] = y; else runs.push([y, y]); } // a 1-row inner line doesn't split the fist
for (const [y0, y1] of runs) {
  if (y1 - y0 < 4) { for (let y = y0; y <= y1; y++) set(PAD_L - 1, y + PAD_T, OUTLINE); continue; } // short cut: just close it
  for (let y = y0; y <= y1; y++) {
    const end = y - y0 < 2 || y1 - y < 2; // rounded ends: no bulge on the first / last two rows
    if (end) set(PAD_L - 1, y + PAD_T, OUTLINE);
    else { set(PAD_L - 1, y + PAD_T, get(0, y)); set(PAD_L - 2, y + PAD_T, OUTLINE); }
  }
}
fs.writeFileSync(OUT, PNG.sync.write(out));
console.log(`${W} × ${H}; top band cols ${t0}–${t1}; left cut runs ${runs.map((r) => r.join('–')).join(', ')} → ${OUT}`);
