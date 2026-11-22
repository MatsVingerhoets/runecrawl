// sys-15b (owner 2026-11-22): the reveal pulse's light as RAYS — a fan of soft streaks pouring down from the eye over
// the whole room, like sunlight through a gap in the clouds. This picture is the room's DARKNESS with the rays cut out of
// it (veil colour, alpha = how dark): the board draws the room in its own lit colours and lays this over it, so the
// room shows in its real colours where the rays land and nothing tints it. (A mask would do the same, but masks do not
// draw on the canvas renderer the headless captures use.)
// Separate rays of different width and strength with dimmer gaps between them, strongest under the eye, thinning out in
// whole steps towards the walls, no outline, no straight cut anywhere.
// usage: node scripts/reveal-rays-make.mjs <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const W = 160, H = 160, ax = W / 2, ay = 4, REACH = 235, STEPS = 9, VEIL = [0x1e, 0x17, 0x12]; // the room's square; apex = the eye at its top wall; the far corners are ~175 px away
// [angle from straight down in degrees, half-width in degrees, strength]
const RAYS = [[-84, 5, 0.6], [-66, 7, 0.85], [-50, 4, 0.55], [-37, 8, 1], [-21, 5, 0.7], [-8, 7, 0.95], [6, 4, 0.6], [19, 8, 1], [35, 5, 0.75], [49, 7, 0.9], [64, 4, 0.55], [78, 7, 0.8]];
const p = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const dx = x + 0.5 - ax, dy = y + 0.5 - ay, d = Math.hypot(dx, dy), ang = (Math.atan2(dx, dy) * 180) / Math.PI;
  let ray = 0;
  for (const [a, w, s] of RAYS) { const off = Math.abs(ang - a) / w; if (off < 1) ray = Math.max(ray, s * (off < 0.6 ? 1 : 0.6)); } // a ray: full core, softer rim
  const near = Math.max(0, 1 - d / 70) * 0.5; // the light is whole right under the eye and breaks into rays further out
  const fall = Math.max(0, 1 - d / REACH); // thins out with distance
  const light = Math.min(1, Math.max(ray, 0.16 + near)) * Math.pow(fall, 0.55);
  const a = Math.round(light * STEPS) / STEPS; // whole steps: pixel art, no smooth gradient
  const i = (y * W + x) * 4; p.data[i] = VEIL[0]; p.data[i + 1] = VEIL[1]; p.data[i + 2] = VEIL[2]; p.data[i + 3] = Math.round((1 - a) * 255);
}
fs.writeFileSync(process.argv[2], PNG.sync.write(p));
console.log(process.argv[2], W, H);
