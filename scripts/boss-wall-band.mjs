// board-hd-07 mock (owner 2026-10-27: the back wall is "too noisy"): the glyph rows beside the frieze (x 0–124, y 8–42,
// mirrored) become the regular rooms' band wall_top_01 as drawn (y 17–40) with the frame stone (hd_wall_stone_a) continued
// from each top corner around it. Usage: node scripts/boss-wall-band.mjs <out.png> [in = art/gen/boss_wall_top_03.png]
import { PNG } from 'pngjs'; import fs from 'fs';
const stone = PNG.sync.read(fs.readFileSync('art/gen/candidates/hd_wall_stone_a.png'));
const w = PNG.sync.read(fs.readFileSync(process.argv[3] ?? 'art/gen/boss_wall_top_03.png')), t = PNG.sync.read(fs.readFileSync('art/gen/wall_top_01.png'));
const W = w.width, X0 = 0, X1 = 124, Y0 = 8, Y1 = 42, BAND = 24, by0 = 17; // the band right under the corner's joint (rows 15–16)
const put = (x, y, sx, sy) => { const s = (sy * t.width + sx) * 4, d = (y * W + x) * 4; t.data.copy(w.data, d, s, s + 3); w.data[d + 3] = 255;
  const m = (y * W + (W - 1 - x)) * 4; t.data.copy(w.data, m, s, s + 3); w.data[m + 3] = 255; };
for (let x = X0; x <= X1; x++) {
  for (let y = by0; y < by0 + BAND; y++) put(x, y, x - X0, y - by0);              // the regular band, as drawn
  for (const y of [...Array(Y1 + 1 - Y0).keys()].map((r) => r + Y0).filter((y) => y < by0 || y >= by0 + BAND)) { // the frame stone (hd_wall_stone_a) continued from each top corner, rows as in the corner
    const st = (sx) => { const i = (y * stone.width + ((sx % 128) + 128) % 128) * 4; return [stone.data[i], stone.data[i + 1], stone.data[i + 2], 255]; };
    w.data.set(st(16 + x), (y * W + x) * 4);                    // left: x 0 of the wall = texture x 16 (corner_tl is 0–15)
    w.data.set(st((W - 1 - x) - 224), (y * W + (W - 1 - x)) * 4); // right: continues leftward from corner_tr (texture 112–127)
  }
}
fs.writeFileSync(process.argv[2], PNG.sync.write(w));
