// Inventory hotbar, step 1 (ticket inventory-hotbar + item-icons-01): one slot frame and the first item icon, authored
// on the content-kit palette (art/CONTENT-KIT.md §3) at the kit's density — 1 authored px = 2 screen px.
//   ui_slot_01           28×28 → 56×56 (_m 24×24 → 48, _s 20×20 → 40, _xs 18×18 → 36 on narrower screens): joint-brown outline, an inset bevel (dark top-left, light bottom-right) round a
//                        recessed 16×16 well, like a Minecraft slot in tomb stone
//   ui_item_key_bronze_01 24×24 → 48×48 (_m 20×20 → 40, _s 16×16 → 32): the room key (content_key_01) redrawn bigger — ring bow, shaft, two teeth —
//                        in the same worn-gold tones
// Usage: node scripts/hotbar-kit.mjs → art/gen/<name>.png + client/public/art/ui/<name>.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const K = { o: '#2c1f10', D: '#352615', w: '#443118', L: '#745c3a', G: '#b8923c', m: '#8e6e2c', d: '#7a5c28' };

function write(name, rows) {
  const W = rows[0].length, H = rows.length;
  const png = new PNG({ width: W, height: H });
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(K[ch].slice(i, i + 2), 16));
    const o = (y * W + x) * 4; png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255;
  }));
  const buf = PNG.sync.write(png);
  fs.mkdirSync('client/public/art/ui', { recursive: true });
  for (const f of [`art/gen/${name}.png`, `client/public/art/ui/${name}.png`]) fs.writeFileSync(f, buf);
  console.log('wrote', name, W, H);
}

// the slot: outline, then the inset bevel, then the well. Three sizes (owner, 2026-10-01: 20 % bigger, then 20 % again) —
// 28 × 28 → 56 px, 24 × 24 → 48 px (`_m`, below 560 px wide) and the first 20 × 20 → 40 px (`_s`, phones)
const slotRows = (n) => Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => {
  const e = n - 1;
  if (x === 0 || y === 0 || x === e || y === e) return 'o';
  if (x === 1 || y === 1) return x === e - 1 || y === e - 1 ? 'w' : 'D'; // shadowed top + left edge (the two odd corners mid tone)
  if (x === e - 1 || y === e - 1) return 'L'; // lit bottom + right edge
  return 'w';
}).join(''));
write('ui_slot_01', slotRows(28));
write('ui_slot_01_m', slotRows(24));
write('ui_slot_01_s', slotRows(20));
write('ui_slot_01_xs', slotRows(18)); // 36 px: ten slots on a 390-px phone (owner 2026-10-03: one more square)

const KEY = [
  '..oooo..........',
  '.oGmmmo.........',
  'oGmoomdooooooooo',
  'omo..odGmmmmmmmo',
  'omo..odddddddddo',
  'omdooddooomdomdo',
  '.oddddo..omdoooo',
  '..oooo...oooo...',
];
const pad = (rows, n, top) => {
  const blank = '.'.repeat(n);
  const side = (n - rows[0].length) / 2;
  return [...Array(top).fill(blank), ...rows.map((r) => '.'.repeat(side) + r + '.'.repeat(side)), ...Array(n - top - rows.length).fill(blank)];
};
// sits 1 px high: the stack count goes under the teeth
write('ui_item_key_bronze_01_s', pad(KEY, 16, 3));

// the same key 25 % bigger for the 48-px slot (`_m`): a 10 × 10 ring with a 2 × 2 hole, a 2-px shaft, the same two teeth
const KEY_L = [
  '...oooo.............',
  '.ooGGmmoo...........',
  'oGGmmmmmdo..........',
  'oGmmoommdooooooooooo',
  'ommo..omdGmmmmmmmmmo',
  'omdo..oddddddddddddo',
  'omddoodddooooomdomdo',
  'oddddddddo...omdomdo',
  '.ooddddoo....omdoooo',
  '...oooo......oooo...',
];
write('ui_item_key_bronze_01_m', pad(KEY_L, 20, 4));

// and 50 % bigger for the 56-px slot: a 12 × 12 ring with a 4 × 4 hole, a 3-px shaft, 3-px teeth
const KEY_XL = [
  '....oooo................',
  '..ooGGmmoo..............',
  '.oGGmmmmmmo.............',
  'oGmmoooommdo............',
  'oGmo....omdooooooooooooo',
  'ommo....omdGmmmmmmmmmmmo',
  'ommo....oddmmmmmmmmmmmmo',
  'omdo....oddddddddddddddo',
  'omddoooodddoooommdoommdo',
  '.oddddddddo...ommdoommdo',
  '..ooddddoo....ommdoooooo',
  '....oooo......ooooo.....',
];
write('ui_item_key_bronze_01', pad(KEY_XL, 24, 5));
