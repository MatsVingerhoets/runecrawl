// Board HD (art/BOARD-HD.md, board-hd-01 v3, owner 2026-10-11: "the difference between the big tile floors and small
// ones is too large … make sure they are alike but just the stones themselves are ordered differently"): the four room
// floors are the four untouched 128×128 quarters of ONE 256×256 take (art/gen/candidates/hd_floor_big_b.png), so stone
// size, chips and tone are identical and only the arrangement differs. The passages are cut from the same take
// (scripts/board-hd-passages.mjs, then scripts/board-hd-walls.mjs).
// Usage: node scripts/board-hd-floors.mjs → art/gen/floor_base_01…04.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/hd_floor_big_b.png'));
[[0, 0], [128, 0], [0, 128], [128, 128]].forEach(([x0, y0], i) => {
  const out = new PNG({ width: 128, height: 128 });
  for (let y = 0; y < 128; y++) src.data.copy(out.data, y * 128 * 4, ((y0 + y) * src.width + x0) * 4, ((y0 + y) * src.width + x0 + 128) * 4);
  const name = `floor_base_0${i + 1}`;
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log(name, x0, y0);
});
