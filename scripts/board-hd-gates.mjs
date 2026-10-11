// Board HD gates (art/BOARD-HD.md, board-hd-04; owner 2026-10-11 "continue with the bars"): the eight gate pieces are
// untouched crops of ONE generated 64×24 closed top gate (rd_pro__default, the wall stone as reference, a stone +
// bronze palette) — no pixel is recoloured, resampled or redrawn. Layout of the take (art/PROMPTS.md batch 17):
// lintel rows 0–3, mortar row 4, five bronze bars from row 5 with their feet on rows 21–23, 8-px stone jambs each side.
//   gate_top_closed_01     64×24  the take itself
//   gate_bottom_closed_01  64×16  rows 8–23 (the bottom wall is 16 px: jambs + bars, no lintel)
//   gate_left/right_closed_01  16×64  lintel + bar tips (16×8 column crop over two bars) | the same column's bar rows
//                                      stacked down the doorway, ending on the bar feet | a stone block of the two jambs —
//                                      so the bars run along the doorway as in the old kit (a barred block, never a ladder)
//   gate_*_open_01         same footprints, only the frame rows kept, the rest transparent so the raised gate shows the
//                                      door piece beneath its bar tips
// Usage: node scripts/board-hd-gates.mjs [take]   (default: PICKED) → art/gen/gate_*_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const PICKED = 'hd_gate_closed_c.png'; // owner's pick goes here
const take = process.argv[2] ?? PICKED;
const src = PNG.sync.read(fs.readFileSync(`art/gen/candidates/${take}`));
if (src.width !== 64 || src.height !== 24) throw new Error(`expected 64×24, got ${src.width}×${src.height}`);
const BAR_X = 20; // a 16-px column holding two bars and their gaps (x 20–35 of the take)
const TIPS = 8; // lintel + mortar + 3 rows of bar tips

const blank = (w, h) => new PNG({ width: w, height: h });
const blit = (dst, img, dx, dy) => { for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) { const s = (y * img.width + x) * 4, o = ((dy + y) * dst.width + dx + x) * 4; img.data.copy(dst.data, o, s, s + 4); } };
const crop = (x0, y0, w, h) => { const o = blank(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = ((y0 + y) * src.width + x0 + x) * 4, d = (y * w + x) * 4; src.data.copy(o.data, d, s, s + 4); o.data[d + 3] = 255; } return o; };
const save = (name, img) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(img)); console.log(name, img.width, img.height); };

// top / bottom
save('gate_top_closed_01', crop(0, 0, 64, 24));
save('gate_bottom_closed_01', crop(0, 8, 64, 16));
const topOpen = blank(64, 24); blit(topOpen, crop(0, 0, 64, TIPS), 0, 0); save('gate_top_open_01', topOpen);
const bottomOpen = blank(64, 16); blit(bottomOpen, crop(0, 8, 8, 16), 0, 0); blit(bottomOpen, crop(56, 8, 8, 16), 56, 0); save('gate_bottom_open_01', bottomOpen);

// sides: 8 rows lintel + tips | 48 rows of bars (3 × rows 8–19, then rows 12–23 so the feet land on the block) | 8 rows stone
const stoneBlock = blank(16, 8); blit(stoneBlock, crop(0, 12, 8, 8), 0, 0); blit(stoneBlock, crop(56, 12, 8, 8), 8, 0);
const side = (closed) => {
  const o = blank(16, 64);
  blit(o, crop(BAR_X, 0, 16, TIPS), 0, 0);
  if (closed) { for (let i = 0; i < 3; i++) blit(o, crop(BAR_X, 8, 16, 12), 0, 8 + i * 12); blit(o, crop(BAR_X, 12, 16, 12), 0, 44); }
  blit(o, stoneBlock, 0, 56);
  return o;
};
for (const s of ['left', 'right']) { save(`gate_${s}_closed_01`, side(true)); save(`gate_${s}_open_01`, side(false)); }
