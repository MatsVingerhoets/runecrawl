// Item-use modal kit (ticket item-modal-01, art/ITEM-MODAL.md): reference sprites + review captures of the modal frame.
// The art itself is generated in client/src/game/modalFrame.ts (the modal draws it at its real size); this script
// imports that file, so the captures are exactly what the game shows. Board density: 1 art px = 2 screen px (owner,
// 2026-10-01: "the somewhat blockier style we use now"). Owner-approved 2026-10-01: every piece below.
//   ui_modal_frame_01   a 40 × 40 sample of the border + corner plates (reference only; the modal generates its own)
//   ui_modal_crest_01   27 × 14: the red gem in a brass bezel with two small iron wings, 4 px above the top edge
//   ui_modal_page_01    224 × 320 page texture (stains, flecks, hairline cracks), never tiled
//   ui_modal_stud_01    9 × 17 brass diamond on a short iron rod, two per side edge (30 % / 72 % of the height)
//   ui_modal_diamond_01 9 × 9 brass diamond, centred on the bottom edge
//   modal-frame-01…04.png review captures, one per approved step, over the dimmed board + a 6× zoom
// Usage: node scripts/modal-kit.mjs (Node ≥ 22.18 strips the TypeScript types) → art/gen/ + client/public/art/ui/ + client/public/art/
import fs from 'node:fs';
import { PNG } from 'pngjs';

import { CREST, CREST_RISE, DIAMOND, MODAL_COLORS as C, STUD, frameArt, modalArt, pageArt, paste } from '../client/src/game/modalFrame.ts';

const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
const CORNER = 18;

function toPng(g, scale = 1) {
  const H = g.length, W = g[0].length;
  const png = new PNG({ width: W * scale, height: H * scale });
  for (let y = 0; y < H * scale; y++) for (let x = 0; x < W * scale; x++) {
    const k = g[Math.floor(y / scale)][Math.floor(x / scale)];
    if (!k) continue;
    const o = (y * W * scale + x) * 4;
    [png.data[o], png.data[o + 1], png.data[o + 2]] = rgb(C[k]);
    png.data[o + 3] = 255;
  }
  return png;
}

const nine = frameArt(CORNER * 2 + 4, CORNER * 2 + 4); // reference sample: corners + a few px of each edge
fs.mkdirSync('client/public/art/ui', { recursive: true });
for (const f of ['art/gen/ui_modal_frame_01.png', 'client/public/art/ui/ui_modal_frame_01.png']) fs.writeFileSync(f, PNG.sync.write(toPng(nine)));

/** Review capture: `art` (a grid) at 2× centred over the dimmed board, and a 6× zoom of the 40 × 40 art px at (zx, zy). */
function capture(file, art, zx, zy) {
  const board = PNG.sync.read(fs.readFileSync('client/public/art/boss-room-final.png'));
  const SW = 500, SH = 620, ZOOM = 6, ZW = 40;
  const out = new PNG({ width: SW + 24 + ZW * ZOOM, height: SH });
  const set = (x, y, [r, g, b]) => { const o = (y * out.width + x) * 4; out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255; };
  const bg = rgb('#1e150a');
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) set(x, y, bg);
  const ox = Math.floor((board.width - SW) / 2), oy = Math.floor((board.height - SH) / 2);
  const back = [];
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const o = ((oy + y) * board.width + ox + x) * 4;
    back[y * SW + x] = [0, 1, 2].map((c) => Math.round(board.data[o + c] * 0.28 + bg[c] * 0.72)); // the 72 % backdrop
    set(x, y, back[y * SW + x]);
  }
  const fx = Math.floor((SW - art[0].length * 2) / 2), fy = Math.floor((SH - art.length * 2) / 2);
  art.forEach((row, y) => row.forEach((k, x) => {
    if (!k) return;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) set(fx + x * 2 + dx, fy + y * 2 + dy, rgb(C[k]));
  }));
  for (let y = 0; y < ZW; y++) for (let x = 0; x < ZW; x++) {
    const k = art[zy + y]?.[zx + x];
    const under = back[(fy + (zy + y) * 2) * SW + fx + (zx + x) * 2] ?? bg;
    for (let dy = 0; dy < ZOOM; dy++) for (let dx = 0; dx < ZOOM; dx++) set(SW + 24 + x * ZOOM + dx, (SH - ZW * ZOOM) / 2 + y * ZOOM + dy, k ? rgb(C[k]) : under);
  }
  fs.writeFileSync(`client/public/art/${file}`, PNG.sync.write(out));
}

// one capture per approved step: 01 border + corner plates, 02 + the gem crest, 03 + the worn page, 04 + the brass accents
capture('modal-frame-01.png', frameArt(170, 240), 0, 0);
const withCrest = [...Array.from({ length: CREST_RISE }, () => Array(171).fill(null)), ...frameArt(171, 240)];
paste(withCrest, CREST, (171 - CREST[0].length) / 2, 0);
capture('modal-frame-02.png', withCrest, 66, 0);
const worn = [...Array.from({ length: CREST_RISE }, () => Array(171).fill(null)), ...frameArt(171, 240, { worn: true })];
paste(worn, CREST, (171 - CREST[0].length) / 2, 0);
capture('modal-frame-03.png', worn, 8, 100);
capture('modal-frame-04.png', modalArt(171, 240), 0, Math.round(CREST_RISE + 240 * 0.3) - 20);
const sprite = (rows) => toPng(rows.map((r) => [...r].map((c) => (c === '.' ? null : c))));
for (const [name, art] of [['ui_modal_crest_01', sprite(CREST)], ['ui_modal_stud_01', sprite(STUD)], ['ui_modal_diamond_01', sprite(DIAMOND)], ['ui_modal_page_01', toPng(pageArt())]])
  for (const f of [`art/gen/${name}.png`, `client/public/art/ui/${name}.png`]) fs.writeFileSync(f, PNG.sync.write(art));
console.log('wrote ui_modal_* + modal-frame-01…04.png');
