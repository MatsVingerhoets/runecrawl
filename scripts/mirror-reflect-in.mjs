// sys-15: the floating Mirror Charm centred on a clear 64 × 64 canvas — the start frame for Retro Diffusion's reflect
// animation (the animation keeps the start frame's transparency, so the mirror's dark outline survives).
// usage: node scripts/mirror-reflect-in.mjs  → art/gen/mirror_reflect_in.png
import fs from 'node:fs';
import { PNG } from 'pngjs';
const p = PNG.sync.read(fs.readFileSync('client/src/game/fx/mirror_float_01.png')), o = new PNG({ width: 64, height: 64 });
PNG.bitblt(p, o, 0, 0, p.width, p.height, (64 - p.width) >> 1, (64 - p.height) >> 1);
fs.writeFileSync('art/gen/mirror_reflect_in.png', PNG.sync.write(o));
