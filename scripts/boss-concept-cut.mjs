// board-hd-07 (owner 2026-10-27: the RD boss-room concept "looks cool as heck … can you try to implement the whats good
// stuff in the old room?"): cuts the back wall and the brazier out of the concept as drawn (PROMPTS row 91,
// art/gen/candidates/boss-room-concept1-0.png = the room's left half at board scale). Wall: x 16–183, rows 0–47 (the
// carved frieze with the figure panel at the room's axis) and the same pixels mirrored for the right half, as the concept is
// mirrored. Brazier: per row between its dark outline, plus the flame (see below).
// No pixel recoloured or resampled. node scripts/boss-concept-cut.mjs → art/gen/boss_wall_top_03.png, boss_brazier_03.png
import fs from 'node:fs'; import { PNG } from 'pngjs';
const c = PNG.sync.read(fs.readFileSync('art/gen/candidates/boss-room-concept1-0.png'));
const px = (x, y) => (y * c.width + x) * 4;
const wall = new PNG({ width: 336, height: 48 });
for (let y = 0; y < 48; y++) for (let x = 0; x < 336; x++) { const sx = 16 + (x < 168 ? x : 335 - x); c.data.copy(wall.data, (y * 336 + x) * 4, px(sx, y), px(sx, y) + 4); }
fs.writeFileSync('art/gen/boss_wall_top_03.png', PNG.sync.write(wall)); console.log('boss_wall_top_03 336 x 48');
// brazier: per row, everything between its left and right dark outline inside the box (bowl and plinth), plus the red
// flame pixels above the bowl (no outline there)
const [BX, BY, BW, BH] = (process.env.BOX ?? '48,68,28,36').split(',').map(Number), DARK = +(process.env.DARK ?? 140);
const rgb = (x, y) => { const i = px(x, y); return [c.data[i], c.data[i + 1], c.data[i + 2]]; };
const dark = (x, y) => { const [r, g, bl] = rgb(x, y); return r + g + bl < DARK; };
const flame = (x, y) => { const [r, g, bl] = rgb(x, y); return r > 140 && r - g > 40 && r - bl > 50; };
const b = new PNG({ width: BW, height: BH });
for (let y = BY; y < BY + BH; y++) {
  let l = -1, r = -1;
  for (let x = BX; x < BX + BW; x++) if (dark(x, y)) { if (l < 0) l = x; r = x; }
  for (let x = BX; x < BX + BW; x++) if ((l >= 0 && x >= l && x <= r && r - l >= 6 && r - l < BW - 3) || (flame(x, y) && y >= BY + 2)) c.data.copy(b.data, ((y - BY) * BW + x - BX) * 4, px(x, y), px(x, y) + 4);
}
fs.writeFileSync(process.env.BOUT ?? 'art/gen/boss_brazier_03.png', PNG.sync.write(b)); console.log('brazier', BW, 'x', BH);
