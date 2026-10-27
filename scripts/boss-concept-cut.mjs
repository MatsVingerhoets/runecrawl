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

// dais (owner 2026-10-27: "give it a shot, if only for conceptual purposes"): its left half as drawn — x 111 to the axis,
// from the frieze's base (y 48) to the stairs; below y 134 only the stairs (x ≥ 152: rubble lies beside them) — mirrored
const D = { x0: 111, y0: 48, y1: 141, stairsFrom: 134, stairsX: 152 }, half = 184 - D.x0;
const dais = new PNG({ width: 2 * half, height: D.y1 - D.y0 });
for (let y = D.y0; y < D.y1; y++) for (let x = D.x0; x < 184; x++) {
  if (y >= D.stairsFrom && x < D.stairsX) continue;
  for (const dx of [x - D.x0, 2 * half - 1 - (x - D.x0)]) c.data.copy(dais.data, ((y - D.y0) * dais.width + dx) * 4, px(x, y), px(x, y) + 4);
}
fs.writeFileSync('art/gen/boss_dais_03.png', PNG.sync.write(dais)); console.log('boss_dais_03', dais.width, 'x', dais.height);
// pillar: the stone block at the concept's lower left, as drawn (a box; the floor around it is cut by its dark outline)
const [PX, PY, PW, PH] = (process.env.PBOX ?? '89,150,24,44').split(',').map(Number);
const pil = new PNG({ width: PW, height: PH });
for (let y = PY; y < PY + PH; y++) {
  let l = -1, r = -1;
  for (let x = PX; x < PX + PW; x++) if (dark(x, y)) { if (l < 0) l = x; r = x; }
  if (l < 0 || r - l < 10) continue;
  for (let x = l; x <= r; x++) c.data.copy(pil.data, ((y - PY) * PW + x - PX) * 4, px(x, y), px(x, y) + 4);
}
fs.writeFileSync('art/gen/boss_pillar_03.png', PNG.sync.write(pil)); console.log('boss_pillar_03', PW, 'x', PH);
