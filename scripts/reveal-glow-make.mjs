// sys-15b (owner 2026-11-23): "the room should brighten around the beam" — in its own real colours, no rays, no square.
// This picture is the room's DARKNESS with a soft round hole around the spot where the beam lands (veil colour, alpha =
// how dark): the board draws the room in its lit colours and lays this over it. The light is whole near the beam and
// thins out in whole steps; at the room's edges the darkness is complete again, so no edge or shape shows.
// (A mask would do the same, but masks do not draw on the canvas renderer the headless captures use.)
// usage: node scripts/reveal-glow-make.mjs <out.png> [landX=80] [landY=124]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [out, lx = '80', ly = '124'] = process.argv.slice(2);
const W = 160, H = 160, FULL = 26, REACH = 118, STEPS = 10, VEIL = [0x1e, 0x17, 0x12];
const p = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const d = Math.hypot(x + 0.5 - Number(lx), (y + 0.5 - Number(ly)) * 1.15); // a little flatter than a circle: light lying on a floor
  const edge = Math.min(1, Math.min(x, y, W - 1 - x, H - 1 - y) / 10); // nothing reaches the very border of the room
  const light = Math.max(0, Math.min(1, 1 - (d - FULL) / (REACH - FULL))) * edge;
  const a = Math.round(light * STEPS) / STEPS;
  const i = (y * W + x) * 4; p.data[i] = VEIL[0]; p.data[i + 1] = VEIL[1]; p.data[i + 2] = VEIL[2]; p.data[i + 3] = Math.round((1 - a) * 255);
}
fs.writeFileSync(out, PNG.sync.write(p));
console.log(out, W, H);
