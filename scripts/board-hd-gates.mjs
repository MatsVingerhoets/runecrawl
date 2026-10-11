// Board HD gates v2 (art/BOARD-HD.md, board-hd-04; owner's gate brief 2026-10-11): every gate piece is its OWN
// Retro Diffusion take (rd_pro__default, north closed take f as the family reference, palette hd_gate_palette_v3:
// 6 wall-stone tones + outline + 5 bright bronze + 2 verdigris). Nothing is drawn, cut, rotated or recoloured here;
// the only edit is the open gates' pure-white opening → transparent (the one allowed RD edit), so the door piece
// shows through the raised gate.
//   gate_top_*_01            64×24  face-on, over the top wall's front face (lintel + jambs + bars)
//   gate_bottom_*_01         64×32  the bottom wall is seen from above, so the gate is drawn face-on and spills
//                                   GATE_SPILL (8 px) onto the room floor and into the corridor
//   gate_left/right_*_01     32×64  the same for the side walls — ONE dedicated east/west take, used on both walls
// Usage: node scripts/board-hd-gates.mjs → art/gen/gate_*_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

export const PICKED = {
  gate_top_closed_01: 'hd_gate_n_closed_f.png',
  gate_bottom_closed_01: 'hd_gate_s_closed_a.png',
  gate_left_closed_01: 'hd_gate_ew_closed_a.png',
  gate_right_closed_01: 'hd_gate_ew_closed_a.png',
  gate_top_open_01: 'hd_gate_n_open_c.png',
  gate_bottom_open_01: 'hd_gate_s_open_a.png',
  gate_left_open_01: 'hd_gate_ew_open_c.png',
  gate_right_open_01: 'hd_gate_ew_open_c.png',
};
const WHITE = 250; // the open takes' doorway is painted pure white; anything this bright is the opening

for (const [slot, file] of Object.entries(PICKED)) {
  const src = `art/gen/candidates/${file}`;
  if (!fs.existsSync(src)) { console.log(`skip ${slot}: ${file} not generated yet`); continue; }
  const png = PNG.sync.read(fs.readFileSync(src));
  let cleared = 0;
  if (slot.includes('open')) for (let i = 0; i < png.data.length; i += 4) if (png.data[i] >= WHITE && png.data[i + 1] >= WHITE && png.data[i + 2] >= WHITE) { png.data[i + 3] = 0; cleared++; }
  fs.writeFileSync(`art/gen/${slot}.png`, PNG.sync.write(png));
  console.log(slot, png.width, png.height, file, cleared ? `(${cleared} white px → transparent)` : '');
}
