// sys-15: the Shield barrier as the start frame for a Retro Diffusion break animation (owner 2026-11-19: "can you try
// to let rd make it"). The barrier the board draws (34 x 50 world px), at one px per world unit, centred on a 64 x 64
// black canvas with room for the shards to fly. Black is keyed out again after the take.
// usage: node scripts/shield-break-in.mjs  → art/gen/shield_barrier_in.png (+ an 8x view in /tmp)
import fs from 'node:fs';
import { PNG } from 'pngjs';
const S = 64, cx = 32, cy = 32, rx = 17, ry = 25;
const png = new PNG({ width: S, height: S });
const put = (x, y, [r, g, b]) => { const i = (y * S + x) * 4; png.data[i] = r; png.data[i + 1] = g; png.data[i + 2] = b; png.data[i + 3] = 255; };
const RIM = [0x5a, 0xa8, 0xff], FILL = [0x14, 0x2a, 0x44], LIGHT = [0xd8, 0xec, 0xff];
const inside = (x, y, a, b, ox = cx, oy = cy) => ((x + 0.5 - ox) / a) ** 2 + ((y + 0.5 - oy) / b) ** 2 <= 1;
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
  if (!inside(x, y, rx, ry)) { put(x, y, [0, 0, 0]); continue; }
  put(x, y, inside(x, y, rx - 2, ry - 2) ? FILL : RIM);
  if (inside(x, y, 3, 5, cx - 7, cy - 11)) put(x, y, LIGHT);
}
fs.writeFileSync('art/gen/shield_barrier_in.png', PNG.sync.write(png));
const K = 8, big = new PNG({ width: S * K, height: S * K });
for (let y = 0; y < S * K; y++) for (let x = 0; x < S * K; x++) for (let c = 0; c < 4; c++) big.data[(y * S * K + x) * 4 + c] = png.data[((y / K | 0) * S + (x / K | 0)) * 4 + c];
fs.writeFileSync('/tmp/shield_barrier_in_8x.png', PNG.sync.write(big));
console.log('art/gen/shield_barrier_in.png', S, S);
