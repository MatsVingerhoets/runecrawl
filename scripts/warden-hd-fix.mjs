// board-hd-08 item 3 (owner 2026-10-28: "try to hand fix it first"): RD take 2 of the HD Warden (PROMPTS row 100,
// art/gen/candidates/warden/warden-hd-take2-0.png, 96 × 96) is cut by the canvas: the headdress top (row 0) and the left
// fist (column 0, rows 40–86) run into the edge with no outline. The canvas grows (PAD_L left, PAD_T top, empty rows
// below the figure dropped) and only the cut edges are closed with the sprite's own colours — no RD pixel changes:
//  - top: one more row of the headdress's vertical bands (each column repeats its row-0 colour), an outline above it
//    with rounded corners, and a small gold spike in the middle (the P3 Warden has one; the cut took it);
//  - left (owner: "you just put a straight edge on it, use the other arm as reference … dont copy exactly since the skulls
//    are not mirrored"): the figure is symmetric about x 41.5 (rows 10–39 match exactly), so the cut fist's missing
//    outline (up to 8 px, rows 40–85) is the right fist's outline mirrored; the new pixels take the right fist's stone
//    shading mirrored, but its skulls are left out — the two that land in the new strip (rows 41–52, 66–76) become plain
//    stone, so the fists don't mirror each other. Of the left fist's own skulls the canvas cut two: the outermost one
//    (owner: "you removed the most left skull, can you re add it") is completed with the right fist's top skull as drawn
//    (not mirrored), placed where it best matches the surviving 2-px sliver and clipped to the fist's outline; the
//    nearly whole one at rows 57–65 gets its missing left outline.
// → art/gen/candidates/warden/warden-hd-take2-fix.png. node scripts/warden-hd-fix.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const IN = 'art/gen/candidates/warden/warden-hd-take2-0.png', OUT = 'art/gen/candidates/warden/warden-hd-take2-fix.png';
const src = PNG.sync.read(fs.readFileSync(IN));
const PAD_L = 8, PAD_T = 5, H_SRC = 89; // rows 89–95 of the take are empty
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

// left: the right fist mirrored about AXIS for the columns the canvas cut off
const AXIS2 = 83; // 2 × 41.5: x ↔ 83 − x
const BONE = new Set(['190,175,147', '150,141,120', '169,150,119', '178,159,129', '128,114,93']);
const key = (c) => c.slice(0, 3).join();
const isBone = (x, y) => x >= 0 && x < src.width && y >= 0 && y < src.height && opaque(get(x, y)) && BONE.has(key(get(x, y)));
const STONE = [95, 90, 79, 255];
const MIRRORED_SKULLS = [[41, 52], [66, 76]]; // rows where a mirrored right-fist skull falls into the new strip; filled with the
// mirrored stone of the row just below the skull, so the fist's shading runs on instead of a flat patch
let added = 0;
for (let y = 0; y < H_SRC; y++) {
  let R = -1; for (let x = src.width - 1; x >= 0; x--) if (opaque(get(x, y))) { R = x; break; }
  const L = AXIS2 - R; // where the left edge belongs
  if (R < 0 || L >= 0 || !opaque(get(0, y))) continue; // nothing cut on this row
  const skull = MIRRORED_SKULLS.find(([a, b]) => y >= a && y <= b);
  for (let x = L; x < 0; x++) {
    const c = get(AXIS2 - x, y);
    const below = skull && get(AXIS2 - x, skull[1] + 1);
    set(x + PAD_L, y + PAD_T, skull && x > L ? (opaque(below) && !isOutline(below) ? below : STONE) : c); added++; // the silhouette outline (x = L) always stays
  }
}
// the left fist's own cut skulls
const SKULL_BOX = { x0: 79, x1: 89, y0: 40, y1: 53 }, SKULL_AT = { dx: -86, dy: -1 }; // the right fist's top skull → best fit on the sliver
for (let y = SKULL_BOX.y0; y <= SKULL_BOX.y1; y++) {
  const row = [];
  for (let x = SKULL_BOX.x0; x <= SKULL_BOX.x1; x++) {
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isBone(x + dx, y + dy));
    if (isBone(x, y) || (isOutline(get(x, y)) && near)) row.push(x);
  }
  if (!row.length) continue;
  const ty = y + SKULL_AT.dy;
  let R = -1; for (let x = src.width - 1; x >= 0; x--) if (opaque(get(x, ty))) { R = x; break; }
  const L = AXIS2 - R; // the fist's outline on this row stays
  for (let x = row[0]; x <= row[row.length - 1]; x++) { const tx = x + SKULL_AT.dx; if (tx > L) set(tx + PAD_L, ty + PAD_T, get(x, y)); }
}
for (let y = 58; y <= 64; y++) set(PAD_L - 1, y + PAD_T, OUTLINE); // the nearly whole skull: its left outline
fs.writeFileSync(OUT, PNG.sync.write(out));
console.log(`${W} × ${H}; top band cols ${t0}–${t1}; ${added} px added to the left fist → ${OUT}`);
