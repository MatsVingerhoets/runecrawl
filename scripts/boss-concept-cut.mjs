// board-hd-07 (owner 2026-10-27: the RD boss-room concept "looks cool as heck … can you try to implement the whats good
// stuff in the old room?"): cuts the back wall and the brazier out of the concept as drawn (PROMPTS row 91,
// art/gen/candidates/boss-room-concept1-0.png = the room's left half at board scale). Wall: x 16–183, rows 0–47 (the
// carved frieze, the figure panel at the room's axis, the side base blocks; the concept is the room's left half 1:1) and the same pixels mirrored for the right half, as the concept is
// mirrored. Brazier: per row between its dark outline, plus the flame (see below).
// No pixel recoloured or resampled. node scripts/boss-concept-cut.mjs → art/gen/boss_wall_top_03.png, boss_brazier_03.png
import fs from 'node:fs'; import { PNG } from 'pngjs';
const c = PNG.sync.read(fs.readFileSync('art/gen/candidates/boss-room-concept1-0.png'));
const px = (x, y) => (y * c.width + x) * 4;
// the dais's red → sand (owner 2026-10-27 picked "the 2nd one" of red / sand / olive / terracotta): its one red tone (and 4 px
// of a darker red) swapped for the back wall's stone tones; every other pixel stays as drawn
const DAIS_SAND = new Map([['174,80,56', [130, 92, 63]], ['165,63,42', [119, 85, 58]]]);
const sand = (img) => { for (let i = 0; i < img.data.length; i += 4) { const to = DAIS_SAND.get(`${img.data[i]},${img.data[i + 1]},${img.data[i + 2]}`); if (to) img.data.set(to, i); } return img; };
// back wall (owner 2026-10-27: the patched wall was "like frenkensteins monster … start from scratch"; picked B "it looks the
// best"): RD image_edit version B (PROMPTS row 96, art/gen/candidates/boss-wall-new-B.png) drew the whole left half of a new
// wall on the room (cornice, plain blocks, lotus / ankh / eye panels with turquoise paint, half a slab gate at the axis), 76 rows
// deep. Its room x 16–183 as drawn, snapped to the room's own colours, mirrored; our corners stay. Where B shows the dais
// (x ≥ 125 from y 66) the wall is see-through, so our dais part shows there
const WALL_H = 76, DAIS_Y0 = 62;
const wall = new PNG({ width: 336, height: WALL_H });
const wallB = PNG.sync.read(fs.readFileSync('art/gen/candidates/boss-wall-new-B.png'));
const roomPal = PNG.sync.read(fs.readFileSync('art/gen/candidates/boss-wall-room-palette.png'));
const palette = Array.from({ length: roomPal.width }, (_, i) => [...roomPal.data.subarray(i * 4, i * 4 + 3)]);
const snap = (v) => palette.reduce((b, q) => ((q[0] - v[0]) ** 2 + (q[1] - v[1]) ** 2 + (q[2] - v[2]) ** 2 < (b[0] - v[0]) ** 2 + (b[1] - v[1]) ** 2 + (b[2] - v[2]) ** 2 ? q : b));
for (let y = 0; y < WALL_H; y++) for (let x = 0; x < 168; x++) {
  if (y >= 66 && x + 16 >= 125) continue;
  const i = (y * wallB.width + x + 16) * 4, v = [...snap([...wallB.data.subarray(i, i + 3)]), 255];
  wall.data.set(v, (y * 336 + x) * 4); wall.data.set(v, (y * 336 + 335 - x) * 4);
}
fs.writeFileSync('art/gen/boss_wall_top_03.png', PNG.sync.write(wall)); console.log('boss_wall_top_03 336 x', WALL_H);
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

// dais (owner 2026-10-27: "give it a shot, if only for conceptual purposes" → "the path and the platform is connected weirdly
// with the backwall"): its left half as drawn — x 111 to the axis, from where the wall cut ends (y 62) to the stairs' last
// row (y 134, without the shadow / rubble under them) — mirrored; placed at the same spot as in the concept
const D = { x0: 111, y0: DAIS_Y0, y1: 135, stairsFrom: 134, stairsX: 152 }, half = 184 - D.x0;
const dais = new PNG({ width: 2 * half, height: D.y1 - D.y0 });
for (let y = D.y0; y < D.y1; y++) for (let x = D.x0; x < 184; x++) {
  if (y >= D.stairsFrom && x < D.stairsX) continue;
  // owner 2026-10-27 ("the floor got messed with"): the rubble heap at the foot beside the stairs (x 139–151, y 129–133)
  // takes the lowest step's face 12 px further out
  const sx = y >= 129 && x >= 139 && x < D.stairsX ? x - 12 : x;
  for (const dx of [x - D.x0, 2 * half - 1 - (x - D.x0)]) c.data.copy(dais.data, ((y - D.y0) * dais.width + dx) * 4, px(sx, y), px(sx, y) + 4);
}
fs.writeFileSync('art/gen/boss_dais_03.png', PNG.sync.write(sand(dais))); console.log('boss_dais_03', dais.width, 'x', dais.height);
// pillar (owner 2026-10-27: "continue with the pillars"): the concept's block WITH its plinth, as drawn — the block (x 89–111)
// from its top (y 151) and the wider plinth (x 86–114) from y 173; its last row is the plinth's bottom outline, where the
// rubble beside it (x ≥ 106) becomes outline. A hand mask: the concept's floor is as dark as the block's front face
const [PX, PY, PW, PH] = [86, 151, 29, 44], OUTLINE = [45, 28, 18, 255];
const pil = new PNG({ width: PW, height: PH });
for (let y = PY; y < PY + PH; y++) {
  const [l, r] = y < 173 ? [89, 111] : [86, 114];
  for (let x = l; x <= r; x++) {
    const o = ((y - PY) * PW + x - PX) * 4;
    if (y === PY + PH - 1 && x >= 106) pil.data.set(OUTLINE, o); else c.data.copy(pil.data, o, px(x, y), px(x, y) + 4);
  }
}
// …in the dais's sandstone: the concept's block is as dark as our floor (its plinth vanished); each tone, 1.5× lighter
// (outlines < 38 stay), goes to the nearest tone of the wall / dais stone ramp, so cracks, light and plinth stay as drawn
const RAMP = [[45, 28, 18], [58, 36, 22], [73, 52, 33], [89, 63, 43], [99, 70, 48], [109, 78, 53], [119, 85, 58], [130, 92, 63], [140, 100, 68], [150, 107, 73]];
const lum = (v) => (v[0] + v[1] + v[2]) / 3;
for (let i = 0; i < pil.data.length; i += 4) {
  if (!pil.data[i + 3]) continue;
  const L = lum(pil.data.subarray(i, i + 3)), want = L < 38 ? L : L * 1.5;
  pil.data.set(RAMP.reduce((b, r) => (Math.abs(lum(r) - want) < Math.abs(lum(b) - want) ? r : b)), i);
}
fs.writeFileSync('art/gen/boss_pillar_03.png', PNG.sync.write(pil)); console.log('boss_pillar_03', PW, 'x', PH);

// path: the concept's slab path (x 163 to the axis + mirror, 42 wide) as drawn from right under the stairs (y 135, the dark joint before its first slab) to y 175, then
// its olive + light slab pair (rows 176–217) repeated down to the bottom wall (room y 352)
const PATH = { x0: 163, y0: 135, unit: [176, 218], to: 352 }, pw = 2 * (184 - PATH.x0);
const path = new PNG({ width: pw, height: PATH.to - PATH.y0 });
for (let y = PATH.y0; y < PATH.to; y++) {
  // …its first slab (y 142) right under the last step: the concept's shadow rows 135–141 read as a hole on our floor
  const yy = y + 7, sy = yy < PATH.unit[0] ? yy : PATH.unit[0] + ((yy - PATH.unit[0]) % (PATH.unit[1] - PATH.unit[0]));
  const chevron = (sy >= 164 && sy <= 173) || (sy >= 207 && sy <= 216); // owner 2026-10-27: no "arrows" on the slabs
  for (let x = PATH.x0; x < 184; x++) {
    // the light slabs' diagonal crack meets its mirror at the axis as an arrow; those columns take the slab 8 px further out
    const sx = chevron && x >= 176 ? x - 8 : x;
    for (const dx of [x - PATH.x0, pw - 1 - (x - PATH.x0)]) c.data.copy(path.data, ((y - PATH.y0) * pw + dx) * 4, px(sx, sy), px(sx, sy) + 4);
  }
}
fs.writeFileSync('art/gen/boss_path_03.png', PNG.sync.write(path)); console.log('boss_path_03', pw, 'x', path.height);
