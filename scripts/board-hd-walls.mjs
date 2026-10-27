// Board HD (art/BOARD-HD.md, board-hd-02/03, owner 2026-10-11: "the walls and floor do not match at all"): every wall
// piece of the room frame is an untouched crop of ONE generated wall-stone texture (art/gen/candidates/hd_wall_stone_a.png:
// the floor as reference + the floor's hue one step lighter as input_palette), so the frame shares the floor's tint,
// stone drawing and chips. Also writes the corridors' wall bands (the floor strip between them stays the passage crop,
// scripts/board-hd-passages.mjs must run first).
// Usage: node scripts/board-hd-walls.mjs → art/gen/wall_{left,right,bottom}_01.png, corner_{tl,tr,bl,br}_01.png,
//        corridor_{horizontal,vertical}_01.png (wall bands only)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const stone = PNG.sync.read(fs.readFileSync('art/gen/candidates/hd_wall_stone_a.png'));
const crop = (x0, y0, w, h) => {
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((y0 + y) * stone.width + x0 + x) * 4, o = (y * w + x) * 4; stone.data.copy(out.data, o, s, s + 4); out.data[o + 3] = 255; }
  return out;
};
const save = (name, png) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };

save('wall_left_01', crop(0, 4, 16, 120));
save('wall_right_01', crop(112, 4, 16, 120));
save('wall_bottom_01', crop(0, 112, 128, 16));
// corners: plain wall stone. A lotus pillar split over the corners (capital top, base bottom) was rejected by the owner
// 2026-10-11: with the side wall in between, the top and bottom halves read as one pillar torn in two.
save('corner_tl_01', crop(0, 0, 16, 24));
save('corner_tr_01', crop(112, 0, 16, 24));
save('corner_bl_01', crop(0, 112, 16, 16));
save('corner_br_01', crop(112, 112, 16, 16));
// board-hd-07 (owner 2026-10-27: stones without a joint where the stacked side pieces met): each boss-room side is ONE
// strip, top corner to bottom corner (16 × 352), the stone texture continued down its column (it tiles vertically), rows
// offset 16 so its last rows run into corner_bl / br_01 (texture rows 112–127)
// (owner: the bricks that run past the column were cut off "too straight … not finished" on the room side): those rows take
// their edge columns from a whole brick of the same shape — inner edge x 13–15: texture rows 0–14 ← 81–95
const EDGES = { 0: { xs: [13, 15], from: [[0, 14, 81]] } };
const column = (x0) => {
  const out = new PNG({ width: 16, height: 352 }), e = EDGES[x0];
  for (let y = 0; y < 352; y++) for (let x = 0; x < 16; x++) {
    const ty = (y + 16) % 128, tx = x0 + x, f = tx >= e.xs[0] && tx <= e.xs[1] && e.from.find(([a, b]) => ty >= a && ty <= b);
    const sy = f ? f[2] + ty - f[0] : ty, s = (sy * stone.width + tx) * 4, o = (y * 16 + x) * 4;
    stone.data.copy(out.data, o, s, s + 4); out.data[o + 3] = 255;
  }
  return out;
};
const flip = (png) => { // the left side mirrored (owner 2026-10-27: "mirror the left wall to the right one")
  const out = new PNG({ width: png.width, height: png.height });
  for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) png.data.copy(out.data, (y * png.width + x) * 4, (y * png.width + png.width - 1 - x) * 4, (y * png.width + png.width - x) * 4);
  return out;
};
const left = column(0);
save('boss_side_left_02', left);
save('boss_side_right_02', flip(left));
// the bottom wall, corner to corner (owner: the same cut stones where wall_bottom_01 restarted after the corner and every
// 128 px): the texture's rows 112–127 continued from corner_bl_01 (x 0–15 as drawn) to the room's axis, mirrored for the right
// half. The axis falls on a joint (texture x 54–55), which the mirror doubles to 4 px: the column beside it (room x 182) takes
// the brick's edge column (x 181) so the centre joint is 2 px like the others
const bottom = new PNG({ width: 368, height: 16 });
for (let y = 0; y < 16; y++) for (let x = 0; x < 184; x++) {
  // (x 128–142 is the foot of the texture's corner brick, without a top joint here: its two top rows from a bottom-row brick)
  const sx = x === 182 ? 181 : x >= 128 && x <= 142 && y < 2 ? x - 98 : x, s = ((112 + y) * stone.width + (sx % 128)) * 4;
  for (const dx of [x, 367 - x]) { stone.data.copy(bottom.data, (y * 368 + dx) * 4, s, s + 4); bottom.data[(y * 368 + dx) * 4 + 3] = 255; }
}
save('boss_wall_bottom_02', bottom);

// corridor wall bands (18 px each side), over the passage pieces' floor strip
const band = (name, isWall) => {
  const p = PNG.sync.read(fs.readFileSync(`art/gen/${name}.png`));
  for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
    const w = isWall(x, y); if (!w) continue;
    const [bx, by] = w, s = ((by) * stone.width + bx) * 4, o = (y * p.width + x) * 4;
    stone.data.copy(p.data, o, s, s + 3); p.data[o + 3] = 255;
  }
  save(name, p);
};
band('corridor_horizontal_01', (x, y) => (y < 18 ? [40 + x, y] : y >= 62 ? [40 + x, 110 + y - 62] : null));
band('corridor_vertical_01', (x, y) => (x < 18 ? [x, 40 + y] : x >= 62 ? [110 + x - 62, 40 + y] : null));

// corridor transitions (board-hd-03, owner 2026-10-11: "the yellow blocks still look a bit off"): the end blocks over a
// corridor's wall bands, cropped from the stone at the rows / columns the neighbouring room wall uses there, so the
// block courses run on from the room wall into the corridor (transparent over the floor strip).
const transition = (name, w, h, isWall, at) => {
  const out = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!isWall(x, y)) continue;
    const [bx, by] = at(x, y), s = (by * stone.width + bx) * 4, o = (y * w + x) * 4;
    stone.data.copy(out.data, o, s, s + 3); out.data[o + 3] = 255;
  }
  save(name, out);
};
const acrossH = (x, y) => y < 18 || y >= 62, acrossV = (x) => x < 18 || x >= 62;
// horizontal corridor at room y 44; the side walls show stone row (room y − 20) → row 24 + y
transition('corridor_transition_left_01', 16, 80, acrossH, (x, y) => [x, 24 + y]);
transition('corridor_transition_right_01', 16, 80, acrossH, (x, y) => [112 + x, 24 + y]);
// vertical corridor at room x 40; the bottom wall shows stone column (room x − 16) → column 24 + x
transition('corridor_transition_top_01', 80, 16, acrossV, (x, y) => [24 + x, 96 + y]);
transition('corridor_transition_bottom_01', 80, 16, acrossV, (x, y) => [24 + x, 112 + y]);
