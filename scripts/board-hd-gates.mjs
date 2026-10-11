// Board HD gates v6 installer (board-hd-04, owner's second gate brief 2026-10-11: heavy housed bronze gates via Retro
// Diffusion, inside the existing footprints). Copies the picked RD takes into the gate slots; for open takes the pure-white
// opening becomes transparent (the only allowed RD edit). Slots without a pick keep whatever is in art/gen (the hand-drawn
// v5 kit from scripts/gate-kit-hd.mjs) — run that script first when re-installing from scratch.
// Usage: node scripts/board-hd-gates.mjs → art/gen/gate_*_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

export const PICKED = {
  gate_top_closed_01: 'hd_gate6_n_d.png',
  gate_bottom_closed_01: 'hd_gate6_s_a.png',
  gate_left_closed_01: 'hd_gate6_ew_a.png',
  gate_right_closed_01: 'hd_gate6_ew_a.png',
  gate_top_open_01: 'hd_gate6_n_open_a.png',
  gate_bottom_open_01: 'hd_gate6_s_open_a.png',
  gate_left_open_01: 'hd_gate6_ew_open_a.png',
  gate_right_open_01: 'hd_gate6_ew_open_a.png',
};
const WHITE = 250;
for (const [slot, file] of Object.entries(PICKED)) {
  const src = `art/gen/candidates/${file}`;
  if (!fs.existsSync(src)) { console.log(`skip ${slot}: ${file} missing`); continue; }
  const png = PNG.sync.read(fs.readFileSync(src));
  let cleared = 0;
  if (slot.includes('open')) for (let i = 0; i < png.data.length; i += 4) if (png.data[i] >= WHITE && png.data[i + 1] >= WHITE && png.data[i + 2] >= WHITE) { png.data[i + 3] = 0; cleared++; }
  fs.writeFileSync(`art/gen/${slot}.png`, PNG.sync.write(png));
  console.log(slot, png.width, png.height, '←', file, cleared ? `(${cleared} white px → transparent)` : '');
}
