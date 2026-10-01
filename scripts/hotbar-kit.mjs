// Inventory hotbar, step 1 (ticket inventory-hotbar + item-icons-01): one slot frame and the first item icon, authored
// on the content-kit palette (art/CONTENT-KIT.md §3) at the kit's density — 1 authored px = 2 screen px.
//   ui_slot_01           20×20 → 40×40: joint-brown outline, an inset bevel (dark top-left, light bottom-right) round a
//                        recessed 16×16 well, like a Minecraft slot in tomb stone
//   ui_item_key_bronze_01 16×16 → 32×32: the room key (content_key_01) redrawn bigger — ring bow, shaft, two teeth —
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

// the slot: outline, then the inset bevel, then the well
const slot = Array.from({ length: 20 }, (_, y) => Array.from({ length: 20 }, (_, x) => {
  if (x === 0 || y === 0 || x === 19 || y === 19) return 'o';
  if (x === 1 || y === 1) return x === 18 || y === 18 ? 'w' : 'D'; // shadowed top + left edge (the two odd corners mid tone)
  if (x === 18 || y === 18) return 'L'; // lit bottom + right edge
  return 'w';
}).join(''));
write('ui_slot_01', slot);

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
const blank = '.'.repeat(16);
write('ui_item_key_bronze_01', [blank, blank, blank, ...KEY, blank, blank, blank, blank, blank]); // sits 1 px high: the stack count goes under the teeth
