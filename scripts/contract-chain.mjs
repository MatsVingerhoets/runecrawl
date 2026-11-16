// Blood Contract, frozen task (owner 2026-11-16: "show the previous task still but have like chains and a lock on it"):
// a tileable iron chain and a brass padlock for the task card, hand-drawn text maps at the kit's density
// (1 authored px = 2 screen px for the chain, 3 for the lock; styles.css `.hud-frozen`).
//   ui_chain_01    12 × 7, repeats along x: a ring seen from the side, a link seen edge-on through it
//   ui_padlock_01  13 × 14: iron shackle, brass body, keyhole
// Usage: node scripts/contract-chain.mjs → art/gen/<name>.png + client/public/art/ui/<name>.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const K = { o: '#14100c', L: '#c4beb0', M: '#8a8478', D: '#55504a', B: '#a39d90', G: '#e0aa3e', g: '#a8762a', d: '#6b4716', k: '#1c1408', H: '#f6d27a' };

function write(name, rows) {
  const W = rows[0].length, H = rows.length;
  if (rows.some((r) => r.length !== W)) throw new Error(`${name}: ragged rows`);
  const png = new PNG({ width: W, height: H });
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(K[ch].slice(i, i + 2), 16));
    const o = (y * W + x) * 4; png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255;
  }));
  const buf = PNG.sync.write(png);
  for (const f of [`art/gen/${name}.png`, `client/public/art/ui/${name}.png`]) fs.writeFileSync(f, buf);
  console.log('wrote', name, W, H);
}

write('ui_chain_01', [
  '.oooooo.....',
  'oLLLLLLo....',
  'oL.ooooMoooo',
  'BBoBBBBBBBBB',
  'oD.ooooDoooo',
  'oDDDDDDo....',
  '.oooooo.....',
]);

write('ui_padlock_01', [
  '....ooooo....',
  '...oLLLLLo...',
  '..oLoooooMo..',
  '..oLo...oMo..',
  '..oLo...oMo..',
  '.ooooooooooo.',
  'oHGGGGGGGGGgo',
  'oGGGGkkkGGGgo',
  'oGGGkkkkkGGgo',
  'oGGGGkkkGGGgo',
  'oGGGGGkGGGGgo',
  'oGGGGGkGGGGgo',
  'ogggggggggddo',
  '.ooooooooooo.',
]);

// The Blood Contract card's frame (owner 2026-11-16: "the blood contract border the same but red"): the play cards' three
// Retro Diffusion bar pieces with every pixel's own brightness kept and its colour turned to a dark blood red.
for (const part of ['capL', 'capR', 'mid']) {
  const png = PNG.sync.read(fs.readFileSync(`client/public/art/ui/ui_bar_${part}_01.png`));
  for (let o = 0; o < png.data.length; o += 4) {
    const l = 0.3 * png.data[o] + 0.59 * png.data[o + 1] + 0.11 * png.data[o + 2];
    png.data[o] = Math.round(l * 0.95); png.data[o + 1] = Math.round(l * 0.24); png.data[o + 2] = Math.round(l * 0.22);
  }
  const buf = PNG.sync.write(png);
  for (const f of [`art/gen/ui_bar_${part}_red_01.png`, `client/public/art/ui/ui_bar_${part}_red_01.png`]) fs.writeFileSync(f, buf);
  console.log('wrote', `ui_bar_${part}_red_01`);
}
