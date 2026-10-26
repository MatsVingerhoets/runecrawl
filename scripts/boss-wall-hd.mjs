// board-hd-07: the HD boss back wall — RD's left half (PROMPTS row 84, art/gen/candidates/boss-wall-take1-0.png, 168 × 48)
// and the same pixels mirrored for the right half (RD Pro draws at most 256 wide; the wall is symmetric, as the old one).
// No pixel changed. node scripts/boss-wall-hd.mjs → art/gen/boss_wall_top_02.png (336 × 48)
import fs from 'node:fs'; import { PNG } from 'pngjs';
const half = PNG.sync.read(fs.readFileSync('art/gen/candidates/boss-wall-take1-0.png'));
const out = new PNG({ width: half.width * 2, height: half.height });
for (let y = 0; y < half.height; y++) for (let x = 0; x < out.width; x++) {
  const sx = x < half.width ? x : out.width - 1 - x;
  half.data.copy(out.data, (y * out.width + x) * 4, (y * half.width + sx) * 4, (y * half.width + sx) * 4 + 4);
}
fs.writeFileSync('art/gen/boss_wall_top_02.png', PNG.sync.write(out));
console.log('art/gen/boss_wall_top_02.png', out.width, 'x', out.height);
