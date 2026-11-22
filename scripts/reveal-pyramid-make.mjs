// sys-15b (owner 2026-11-22: "can the beams cover all corners like a pyramid"): the reveal pulse's light as a pyramid —
// apex at the eye, its four edges running to the four corners of the room (160 px square, `UP` px under the apex).
// Flat faces in the gold of Retro Diffusion's light cone (art/gen/reveal_eye_above_v1.png), brightness in whole steps
// (no smooth gradient), 1-px-crisp edges, a few dust motes. Drawn additively on the board, so alpha = light.
// usage: node scripts/reveal-pyramid-make.mjs <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const ROOM = 160, UP = 40, W = ROOM, H = UP + ROOM, ax = W / 2, ay = 0;
const p = new PNG({ width: W, height: H });
const side = (x, y, cx, cy) => (cx - ax) * (y - ay) - (cy - ay) * (x - ax); // > 0: left of the ray apex → corner (screen y down)
const set = (x, y, r, g, b, a) => { const i = (y * W + x) * 4; p.data[i] = r; p.data[i + 1] = g; p.data[i + 2] = b; p.data[i + 3] = Math.max(p.data[i + 3], a); };
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const cx = x + 0.5, cy = y + 0.5;
  let face;
  if (cy < UP) { if (side(cx, cy, 0, UP) > 0 || side(cx, cy, W, UP) < 0) continue; face = 'back'; } // above the room: only between the rays to the top corners
  else face = side(cx, cy, 0, H) > 0 ? 'left' : side(cx, cy, W, H) < 0 ? 'right' : 'front';
  const base = { back: 70, left: 104, right: 88, front: 132 }[face];
  const far = Math.floor(Math.hypot(cx - ax, cy - ay) / 28); // light thins out with distance, in steps
  set(x, y, 255, 214, 118, Math.max(36, base - far * 9));
}
// the four edges: a brighter 2-px ray from the apex to each corner
for (const [cx, cy] of [[0, UP], [W - 1, UP], [0, H - 1], [W - 1, H - 1]]) {
  const n = Math.ceil(Math.hypot(cx - ax, cy - ay));
  for (let k = 0; k <= n; k++) {
    const x = Math.round(ax + ((cx - ax) * k) / n), y = Math.round(ay + ((cy - ay) * k) / n), a = Math.round(215 - (k / n) * 90);
    for (const dx of [0, cx < ax ? 1 : -1]) if (x + dx >= 0 && x + dx < W && y >= 0 && y < H) set(x + dx, y, 255, 236, 170, a);
  }
}
// dust motes in the light (fixed spots)
let s = 7; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
for (let k = 0; k < 34; k++) { const x = Math.floor(rnd() * W), y = UP + Math.floor(rnd() * ROOM); set(x, y, 255, 244, 200, 235); }
fs.writeFileSync(process.argv[2], PNG.sync.write(p));
console.log(process.argv[2], W, H);
