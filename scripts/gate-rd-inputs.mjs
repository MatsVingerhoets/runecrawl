// sys-15b gate unlock v2 (owner 2026-11-26): the RD inputs are OUR art, padded onto 64×64 so nothing touches the edge.
//  gate_in_barrier_vault_h.png — the side-view vault barrier as the board draws it at rest (sheet f000 at its crop + emblem base), on black
//  gate_in_null_shard.png / gate_in_rune_vault.png — the hotbar icons (48 px) centred
import fs from 'node:fs';
import { PNG } from 'pngjs';
const read = (f) => PNG.sync.read(fs.readFileSync(f));
const over = (dst, src, ox, oy) => {
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
    const s = (y * src.width + x) * 4, dx = x + ox, dy = y + oy;
    if (dx < 0 || dy < 0 || dx >= dst.width || dy >= dst.height) continue;
    const d = (dy * dst.width + dx) * 4, a = src.data[s + 3] / 255, b = dst.data[d + 3] / 255, o = a + b * (1 - a);
    if (o === 0) continue;
    for (let c = 0; c < 3; c++) dst.data[d + c] = Math.round((src.data[s + c] * a + dst.data[d + c] * b * (1 - a)) / o);
    dst.data[d + 3] = Math.round(o * 255);
  }
};
const canvas = () => new PNG({ width: 64, height: 64 });
const out = (png, name) => { fs.writeFileSync(`art/gen/${name}`, PNG.sync.write(png)); console.log(name); };
// barriers: the frame (sheet at its crop + emblem) on a 64×64 black canvas. Side view (48×44 frame): centred. Face-on
// (44×64 frame, opaque only on rows 5…45): placed 7 px lower than centred, so the board draws the sheet 7 px up (`GATE_SHEET_UP`)
const CROP = { h: { x: 14, y: 0 }, v: { x: 0, y: 4 } }, FRAME = { h: [48, 44], v: [44, 64] }, SIZE = { h: 64, v: 64 }, DOWN = { h: 0, v: 7 };
for (const [kind, o] of [['vault', 'h'], ['vault', 'v'], ['crypt', 'h'], ['crypt', 'v']]) {
  const [w, h] = FRAME[o], frame = new PNG({ width: w, height: h });
  over(frame, read(`art/gen/barrier_sheet_${kind}_${o}_f000.png`), CROP[o].x, CROP[o].y);
  over(frame, read(`art/gen/barrier_emblem_${kind}_${o}.png`), 0, 0);
  const c = new PNG({ width: SIZE[o], height: SIZE[o] });
  for (let i = 3; i < c.data.length; i += 4) c.data[i] = 255; // on black: the barrier is see-through light, keyed back out by brightness afterwards (like the Shield's barrier)
  over(c, frame, (SIZE[o] - w) / 2, (SIZE[o] - h) / 2 + DOWN[o]); out(c, `gate_in_barrier_${kind}_${o}.png`);
}
for (const [icon, name] of [['ui_item_null_shard_01', 'gate_in_null_shard.png'], ['ui_item_rune_vault_01', 'gate_in_rune_vault.png'], ['ui_item_rune_bone_01', 'gate_in_rune_bone.png']]) {
  const c = canvas(); over(c, read(`client/public/art/ui/${icon}.png`), 8, 8); out(c, name);
}
