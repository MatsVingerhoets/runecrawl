// board-hd-04 (owner 2026-10-12: "get rid of this yellow bar on top of the front gate"): the carved top band (RD take i,
// art/gen/candidates/hd_wall_band_i.png) was prompted with "a thin dull worn gold trim line along the top edge". That gold
// row is now the lit stone tone the corner pieces carry on their top row, and the dark shade row under it the corners' second
// row, so the band's ledge runs into the corners as plain stone. Only these two rows change; the carvings stay untouched.
// Usage: node scripts/board-hd-band-ledge.mjs → art/gen/wall_top_01.png (then node scripts/gate-arch-hd.mjs — the top gate copies the band — and npm run art:build)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const SRC = fs.existsSync('art/gen/candidates/hd_wall_band_i.png') ? 'art/gen/candidates/hd_wall_band_i.png' : 'art/gen/wall_top_01.png';
const band = PNG.sync.read(fs.readFileSync(SRC));
const MAP = { 0: { '#a78a48': '#966b49', '#836a38': '#966b49' }, 1: { '#6d4e35': '#8c6444', '#634630': '#8c6444' } }; // row → gold / shade tones → the corners' ledge tones
let changed = 0;
for (const [row, m] of Object.entries(MAP)) for (let x = 0; x < band.width; x++) {
  const o = (+row * band.width + x) * 4; const k = '#' + [0, 1, 2].map((j) => band.data[o + j].toString(16).padStart(2, '0')).join('');
  const to = m[k]; if (!to) continue; [1, 3, 5].forEach((i, j) => { band.data[o + j] = parseInt(to.slice(i, i + 2), 16); }); changed++;
}
fs.writeFileSync('art/gen/wall_top_01.png', PNG.sync.write(band));
console.log(`wall_top_01 from ${SRC}: ${changed} ledge pixels → stone`);
