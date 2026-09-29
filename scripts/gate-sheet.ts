/**
 * Gate kit sheet: a room with four closed gates, the same with four raised gates, and ungated, ×K →
 * client/public/art/kit-gates-xK.png. Usage: npx tsx scripts/gate-sheet.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { CELL, roomParts } from '../client/src/game/roomKit';

const S = 2, K = Number(process.env.K ?? 3), gap = 8;
const cellPx = (CELL / S) * K;
const cache = new Map<string, PNG>();
const img = (name: string) => cache.get(name) ?? (cache.set(name, PNG.sync.read(readFileSync(`art/gen/${name}.png`))), cache.get(name)!);
const sheet = new PNG({ width: 3 * cellPx + 2 * gap, height: cellPx });
sheet.data.fill(0x18); for (let i = 3; i < sheet.data.length; i += 4) sheet.data[i] = 255;
const specs = [
  { north: true, east: true, south: true, west: true, floorVariant: 'floor_base_01', gates: { north: 'closed' as const, east: 'closed' as const, south: 'closed' as const, west: 'closed' as const } },
  { north: true, east: true, south: true, west: true, floorVariant: 'floor_base_03', gates: { north: 'open' as const, east: 'open' as const, south: 'open' as const, west: 'open' as const } },
  { north: true, east: true, south: true, west: true, floorVariant: 'floor_base_02' },
];
specs.forEach((spec, i) => {
  const ox = i * (cellPx + gap);
  for (let y = 0; y < cellPx; y++) for (let x = 0; x < cellPx; x++) { const d = (y * sheet.width + ox + x) * 4; sheet.data[d] = 0x3a; sheet.data[d + 1] = 0x2c; sheet.data[d + 2] = 0x18; }
  for (const part of roomParts(spec)) {
    const p = img(part.name);
    for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
      const s = (y * p.width + x) * 4;
      if (p.data[s + 3] === 0) continue;
      const px = Math.floor(part.x / S) + x, py = Math.floor(part.y / S) + y;
      if (px * K >= cellPx || py * K >= cellPx) continue;
      for (let ky = 0; ky < K; ky++) for (let kx = 0; kx < K; kx++) { const d = ((py * K + ky) * sheet.width + ox + px * K + kx) * 4; sheet.data[d] = p.data[s]; sheet.data[d + 1] = p.data[s + 1]; sheet.data[d + 2] = p.data[s + 2]; }
    }
  }
});
writeFileSync(`client/public/art/kit-gates-x${K}.png`, PNG.sync.write(sheet));
console.log(`wrote client/public/art/kit-gates-x${K}.png`);
