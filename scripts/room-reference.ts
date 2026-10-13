/**
 * Room reference sheet: ONE room assembled from the real atlas at native pixel scale — floor, walls, corners, the four
 * door strips and a corridor stub on every side — on the board's void colour, with no fog, hero, wear or content.
 * Meant as the input / reference image for Retro Diffusion when designing pieces that must sit in these walls (gates).
 * Writes client/public/art/room-reference-1x.png (256 × 256) and room-reference-<K>x.png (nearest-neighbour).
 * Usage: npx tsx scripts/room-reference.ts  [K=4]  [FLOOR=floor_base_01]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { CELL, GAP, PITCH, corridorParts, roomParts, type Part } from '../client/src/game/roomKit';

const K = Number(process.env.K ?? 4);
const atlas = PNG.sync.read(readFileSync('client/public/tiles/runecrawl-32.png'));
const frames = JSON.parse(readFileSync('client/public/tiles/runecrawl-32.json', 'utf8')).frames as Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
const W = CELL + 2 * GAP, H = W; // the cell plus a full gap (corridor) on every side
const out = new PNG({ width: W, height: H });
for (let i = 0; i < out.data.length; i += 4) { out.data[i] = 0x0b; out.data[i + 1] = 0x09; out.data[i + 2] = 0x08; out.data[i + 3] = 255; }

function draw(part: Part, ox: number, oy: number) {
  const f = frames[part.name]?.frame;
  if (!f) { console.warn('missing frame', part.name); return; }
  const sx0 = part.ox ?? 0, sy0 = part.oy ?? 0;
  for (let y = 0; y < part.h; y++) for (let x = 0; x < part.w; x++) {
    const sx = f.x + ((sx0 + x) % f.w), sy = f.y + ((sy0 + y) % f.h); // long walls walk their seamless frame
    const s = (sy * atlas.width + sx) * 4;
    if (atlas.data[s + 3] === 0) continue;
    const px = ox + part.x + x, py = oy + part.y + y;
    if (px < 0 || py < 0 || px >= W || py >= H) continue;
    const d = (py * W + px) * 4;
    out.data[d] = atlas.data[s]!; out.data[d + 1] = atlas.data[s + 1]!; out.data[d + 2] = atlas.data[s + 2]!; out.data[d + 3] = 255;
  }
}

const cell = { x: GAP, y: GAP };
// corridor stubs: east / south belong to this cell's origin, west / north to the (off-canvas) neighbours one pitch away
for (const p of corridorParts('h')) { draw(p, cell.x, cell.y); draw(p, cell.x - PITCH, cell.y); }
for (const p of corridorParts('v')) { draw(p, cell.x, cell.y); draw(p, cell.x, cell.y - PITCH); }
for (const p of roomParts({ north: true, east: true, south: true, west: true, floorVariant: process.env.FLOOR ?? 'floor_base_01' })) draw(p, cell.x, cell.y);

writeFileSync('client/public/art/room-reference-1x.png', PNG.sync.write(out));
const big = new PNG({ width: W * K, height: H * K });
for (let y = 0; y < H * K; y++) for (let x = 0; x < W * K; x++) { const s = ((y / K | 0) * W + (x / K | 0)) * 4, d = (y * W * K + x) * 4; big.data.set(out.data.subarray(s, s + 4), d); }
writeFileSync(`client/public/art/room-reference-${K}x.png`, PNG.sync.write(big));
console.log(`wrote client/public/art/room-reference-1x.png (${W}×${H}) and room-reference-${K}x.png`);
