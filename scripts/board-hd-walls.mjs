// Board HD (art/BOARD-HD.md, board-hd-02/03, owner 2026-10-11: "the walls and floor do not match at all"): every wall
// piece of the room frame is an untouched crop of ONE generated wall-stone texture (art/gen/candidates/hd_wall_stone_a.png:
// the floor as reference + the floor's hue one step lighter as input_palette), so the frame shares the floor's tint,
// stone drawing and chips. Also writes the corridors' wall bands (the floor strip between them stays the passage crop,
// scripts/board-hd-passages.mjs must run first).
// Usage: node scripts/board-hd-walls.mjs → art/gen/wall_{left,right,bottom}_01.png, corner_{tl,tr,bl,br}_01.png (lotus pillar),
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
// corners (board-hd-03, BOARD-HD.md pyramid identity): a 16×40 lotus pillar take (art/gen/candidates/hd_pillar_a.png,
// wall stone as reference); top corners = its lotus capital (rows 0–23), bottom corners = its stepped base (rows 24–39)
const pillar = PNG.sync.read(fs.readFileSync('art/gen/candidates/hd_pillar_a.png'));
const cropPillar = (y0, h) => {
  const out = new PNG({ width: 16, height: h });
  pillar.data.copy(out.data, 0, y0 * 16 * 4, (y0 + h) * 16 * 4);
  for (let i = 3; i < out.data.length; i += 4) out.data[i] = 255;
  return out;
};
save('corner_tl_01', cropPillar(0, 24));
save('corner_tr_01', cropPillar(0, 24));
save('corner_bl_01', cropPillar(24, 16));
save('corner_br_01', cropPillar(24, 16));

// corridor wall bands (18 px each side), over the passage pieces' floor strip
const band = (name, isWall, sx, sy) => {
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
