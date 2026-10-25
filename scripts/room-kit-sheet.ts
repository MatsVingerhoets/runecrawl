/**
 * Renders every door combination of one room-kit cell into a contact sheet (ticket 8 acceptance):
 *   npx tsx scripts/room-kit-sheet.ts  →  client/public/art/kit-room-combos-x3.png (16 door combinations)
 *                                        client/public/art/kit-corridors-x3.png (four rooms, one corridor per axis)
 * Uses the same roomParts() as the renderer and the authored (half-size) PNGs in art/gen.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { CELL, corridorParts, PITCH, roomParts, type Part } from '../client/src/game/roomKit';

const S = 2; // authored px → screen px
const read = (name: string) => PNG.sync.read(readFileSync(`art/gen/${name}.png`));
const cache = new Map<string, PNG>();
const img = (name: string) => cache.get(name) ?? (cache.set(name, read(name)), cache.get(name)!);

const K = 3; // sheet zoom
const cols = 4;
const rows = 4;
const gap = 8;
const cellPx = (CELL / S) * K;
const sheet = new PNG({ width: cols * cellPx + (cols - 1) * gap, height: rows * cellPx + (rows - 1) * gap });
sheet.data.fill(0x18);
for (let i = 3; i < sheet.data.length; i += 4) sheet.data[i] = 255;
for (let i = 0; i < 16; i++) {
  const spec = { north: !!(i & 1), east: !!(i & 2), south: !!(i & 4), west: !!(i & 8), floorVariant: `floor_base_0${(i % 3) + 1}` };
  const ox = (i % cols) * (cellPx + gap);
  const oy = Math.floor(i / cols) * (cellPx + gap);
  // placeholder band
  for (let y = 0; y < cellPx; y++) for (let x = 0; x < cellPx; x++) { const d = ((oy + y) * sheet.width + ox + x) * 4; sheet.data[d] = 0x3a; sheet.data[d + 1] = 0x2c; sheet.data[d + 2] = 0x18; sheet.data[d + 3] = 255; }
  for (const part of roomParts(spec)) {
    const p = img(part.name);
    for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
      const s = (y * p.width + x) * 4;
      if (p.data[s + 3] === 0) continue;
      const px = part.x / S + x, py = part.y / S + y;
      if (px * K >= cellPx || py * K >= cellPx) continue;
      for (let ky = 0; ky < K; ky++) for (let kx = 0; kx < K; kx++) {
        const d = ((oy + py * K + ky) * sheet.width + ox + px * K + kx) * 4;
        sheet.data[d] = p.data[s]; sheet.data[d + 1] = p.data[s + 1]; sheet.data[d + 2] = p.data[s + 2]; sheet.data[d + 3] = 255;
      }
    }
  }
}
writeFileSync('client/public/art/kit-room-combos-x3.png', PNG.sync.write(sheet));
console.log('wrote client/public/art/kit-room-combos-x3.png');

// --- four rooms at the grid pitch: TL–TR joined horizontally, TL–BL vertically, the other gaps empty
const blitParts = (out: PNG, parts: Part[], ox: number, oy: number) => {
  for (const part of parts) {
    const p = img(part.name);
    for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
      const s = (y * p.width + x) * 4;
      if (p.data[s + 3] === 0) continue;
      const px = ox + Math.floor(part.x / S) + x, py = oy + Math.floor(part.y / S) + y; // slots may sit on odd screen px; the sheet rounds down
      for (let ky = 0; ky < K; ky++) for (let kx = 0; kx < K; kx++) {
        const X = px * K + kx, Y = py * K + ky;
        if (X < 0 || Y < 0 || X >= out.width || Y >= out.height) continue;
        const d = (Y * out.width + X) * 4;
        out.data[d] = p.data[s]; out.data[d + 1] = p.data[s + 1]; out.data[d + 2] = p.data[s + 2]; out.data[d + 3] = 255;
      }
    }
  }
};
const P = PITCH / S;
const four = new PNG({ width: (2 * P) * K, height: (2 * P) * K });
for (let i = 0; i < four.data.length; i += 4) { four.data[i] = 0x18; four.data[i + 1] = 0x14; four.data[i + 2] = 0x10; four.data[i + 3] = 255; }
blitParts(four, corridorParts('h'), 0, 0);
blitParts(four, corridorParts('v'), 0, 0);
blitParts(four, roomParts({ north: false, east: true, south: true, west: false, floorVariant: 'floor_base_01' }), 0, 0);
blitParts(four, roomParts({ north: false, east: false, south: false, west: true, floorVariant: 'floor_base_02' }), P, 0);
blitParts(four, roomParts({ north: true, east: false, south: false, west: false, floorVariant: 'floor_base_03' }), 0, P);
blitParts(four, roomParts({ north: false, east: false, south: false, west: false, floorVariant: 'floor_base_01' }), P, P);
writeFileSync('client/public/art/kit-corridors-x3.png', PNG.sync.write(four));
console.log('wrote client/public/art/kit-corridors-x3.png');
