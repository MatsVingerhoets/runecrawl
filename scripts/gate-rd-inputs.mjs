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
{ // barrier: the 48×44 frame, sheet at its crop (x 14, y 0), emblem centred; the frame centred on 64×64
  const frame = new PNG({ width: 48, height: 44 });
  over(frame, read('art/gen/barrier_sheet_vault_h_f000.png'), 14, 0);
  over(frame, read('art/gen/barrier_emblem_vault_h.png'), 0, 0);
  const c = canvas(); for (let i = 3; i < c.data.length; i += 4) c.data[i] = 255; // on black: the barrier is see-through light, keyed back out by brightness afterwards (like the Shield's barrier)
  over(c, frame, 8, 10); out(c, 'gate_in_barrier_vault_h.png');
}
for (const [icon, name] of [['ui_item_null_shard_01', 'gate_in_null_shard.png'], ['ui_item_rune_vault_01', 'gate_in_rune_vault.png']]) {
  const c = canvas(); over(c, read(`client/public/art/ui/${icon}.png`), 8, 8); out(c, name);
}
