// Content kit ticket 5: a worn tomb key for the reward lane (art/CONTENT-KIT.md §3 worn gold, §5b reward slot).
// Seen flat from above: a ring bow on the left, a shaft, two teeth hanging at the right end. Worn-gold body,
// dark-gold shading, two light-gold glints. 10×7 authored → 20×14 on screen (reward slot ≤ 20×20).
// Usage: node scripts/content-key.mjs  → art/gen/content_key_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const MAP = [
  '.oooo.....',
  'oGmmo.....',
  'om.mooooo.',
  'ommdoGmmdo',
  'odddoooooo',
  '.oooo.omod',
  '.......ooo',
];
const INK = { o: '#2c1f10', G: '#b8923c', m: '#8e6e2c', d: '#7a5c28' };
const W = MAP[0].length, H = MAP.length;
const png = new PNG({ width: W, height: H });
MAP.forEach((row, y) => [...row].forEach((ch, x) => {
  if (ch === '.') return;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(INK[ch].slice(i, i + 2), 16));
  const o = (y * W + x) * 4; png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255;
}));
fs.writeFileSync('art/gen/content_key_01.png', PNG.sync.write(png));
console.log('wrote art/gen/content_key_01.png', W, H);
