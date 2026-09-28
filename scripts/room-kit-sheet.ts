/**
 * Renders every door combination of one room-kit cell into a contact sheet (ticket 8 acceptance):
 *   npx tsx scripts/room-kit-sheet.ts  →  client/public/art/kit-room-combos-x3.png (16 door combinations)
 *                                        client/public/art/kit-corridors-x3.png (four rooms, one corridor per axis)
 *                                        client/public/art/kit-wear-x3.png (rows: clean / worn / worn / weathered rooms + every wear piece)
 * Uses the same roomParts() as the renderer and the authored (half-size) PNGs in art/gen.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { CELL, corridorOverlayParts, corridorParts, overlayParts, PITCH, roomParts, WEAR, wearLevelFor, type Part, type WearLevel } from '../client/src/game/roomKit';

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
const blitAlphaLater: ['h' | 'v', Part[]][] = [];
const P = PITCH / S;
const four = new PNG({ width: (2 * P) * K, height: (2 * P) * K });
for (let i = 0; i < four.data.length; i += 4) { four.data[i] = 0x18; four.data[i + 1] = 0x14; four.data[i + 2] = 0x10; four.data[i + 3] = 255; }
blitParts(four, corridorParts('h'), 0, 0);
blitParts(four, corridorParts('v'), 0, 0);
const ALL_WEAR = WEAR.map((d) => d.name);
for (const k of ['sheet:tl:h', 'sheet:tl:h2', 'sheet:tl:h3']) { const o = corridorOverlayParts(k, 'h', ALL_WEAR); if (o.length) { blitAlphaLater.push(['h', o]); break; } }
for (const k of ['sheet:tl:v', 'sheet:tl:v2', 'sheet:tl:v3']) { const o = corridorOverlayParts(k, 'v', ALL_WEAR); if (o.length) { blitAlphaLater.push(['v', o]); break; } }
blitParts(four, roomParts({ north: false, east: true, south: true, west: false, floorVariant: 'floor_base_01' }), 0, 0);
blitParts(four, roomParts({ north: false, east: false, south: false, west: true, floorVariant: 'floor_base_02' }), P, 0);
blitParts(four, roomParts({ north: true, east: false, south: false, west: false, floorVariant: 'floor_base_03' }), 0, P);
blitParts(four, roomParts({ north: false, east: false, south: false, west: false, floorVariant: 'floor_base_01' }), P, P);
// (the corridor wear is blitted once blitAlpha exists, below, before the file is written)

// --- wear: a 4×4 grid of rooms with their placed overlays, and a strip of every piece on a floor swatch
const ALL = WEAR.map((d) => d.name);
const wear = new PNG({ width: (4 * P + 4 * 3) * K, height: (4 * P + 4 * 3 + 40) * K });
for (let i = 0; i < wear.data.length; i += 4) { wear.data[i] = 0x18; wear.data[i + 1] = 0x14; wear.data[i + 2] = 0x10; wear.data[i + 3] = 255; }
const blitAlpha = (out: PNG, parts: Part[], ox: number, oy: number) => {
  for (const part of parts) {
    const p = img(part.name);
    for (let y = 0; y < p.height; y++) for (let x = 0; x < p.width; x++) {
      const s = (y * p.width + x) * 4, a = p.data[s + 3]! / 255;
      if (!a) continue;
      const px = ox + Math.floor(part.x / S) + x, py = oy + Math.floor(part.y / S) + y; // slots may sit on odd screen px; the sheet rounds down
      for (let ky = 0; ky < K; ky++) for (let kx = 0; kx < K; kx++) {
        const X = px * K + kx, Y = py * K + ky;
        if (X < 0 || Y < 0 || X >= out.width || Y >= out.height) continue;
        const d = (Y * out.width + X) * 4;
        out.data[d] = Math.round(out.data[d]! * (1 - a) + p.data[s]! * a);
        out.data[d + 1] = Math.round(out.data[d + 1]! * (1 - a) + p.data[s + 1]! * a);
        out.data[d + 2] = Math.round(out.data[d + 2]! * (1 - a) + p.data[s + 2]! * a);
      }
    }
  }
};
// rows by wear level: clean, slightly worn, slightly worn, more weathered — the first keys of each level
const rowsByLevel: WearLevel[] = ['clean', 'worn', 'worn', 'weathered'];
const keysOf = (level: WearLevel, n: number, skip = 0) => { const out: string[] = []; for (let i = 0; out.length < n + skip; i++) if (wearLevelFor(`sheet:${i}`) === level) out.push(`sheet:${i}`); return out.slice(skip); };
const sheetKeys = [...keysOf('clean', 4), ...keysOf('worn', 8), ...keysOf('weathered', 4)];
for (const [, o] of blitAlphaLater) blitAlpha(four, o, 0, 0);
writeFileSync('client/public/art/kit-corridors-x3.png', PNG.sync.write(four));
console.log('wrote client/public/art/kit-corridors-x3.png (with corridor wear)');
let decorated = 0;
for (let i = 0; i < 16; i++) {
  const key = sheetKeys[i]!;
  const ox = (i % 4) * (P + 3), oy = Math.floor(i / 4) * (P + 3);
  blitParts(wear, roomParts({ north: false, east: false, south: false, west: false, floorVariant: `floor_base_0${(i % 3) + 1}` }), ox, oy);
  const o = overlayParts(key, ALL);
  if (o.length) decorated++;
  blitAlpha(wear, o, ox, oy);
}
void rowsByLevel;
// the strip: every piece over a floor swatch, in registry order
let sx = 2;
const sy = 4 * P + 4 * 3 + 8;
for (const d of WEAR) {
  const w = d.w / S + 4, h = d.h / S + 4;
  for (let y = 0; y < h * K; y++) for (let x = 0; x < w * K; x++) { const fp = img('floor_base_01'); const s = (((y / K | 0) % 64) * 64 + ((x / K | 0) % 64)) * 4; const dd = ((sy * K + y) * wear.width + sx * K + x) * 4; if (dd + 3 < wear.data.length) { wear.data[dd] = fp.data[s]!; wear.data[dd + 1] = fp.data[s + 1]!; wear.data[dd + 2] = fp.data[s + 2]!; } }
  blitAlpha(wear, [{ name: d.name, x: 2 * S, y: 2 * S, w: d.w, h: d.h, layer: 'overlay' }], sx, sy);
  sx += w + 2;
  if (sx > 4 * P) break;
}
writeFileSync('client/public/art/kit-wear-x3.png', PNG.sync.write(wear));
console.log(`wrote client/public/art/kit-wear-x3.png (${decorated}/16 rooms decorated, ${WEAR.length} pieces; rows = clean, worn, worn, weathered)`);
