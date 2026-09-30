// Boss-teleport 5 (owner, 2026-09-30: "the warden should have an idle animation"): the Warden's idle loop, derived from
// the approved sprite boss_warden_01 (never re-generated, so the frames always match it). A heavy stone breath:
//   - the upper body (head, torso, arms and fists) settles 1 authored px (2 screen px) and rises again; the legs stay
//     planted, the torso overlaps their top row so no gap opens at the waist
//   - the red eye and the chest core pulse dim → bright → dim with the breath, like the power inside it
// 12 frames at 6 fps = a 2-s loop.
// Also writes the crumble pieces (owner: "when it dies it crumbles"): every 4 × 4 authored-px block (8 screen px: chunky stone blocks) of the sprite that
// has a pixel in it, as [x, y] in authored px → client/src/game/wardenChunks.json (the renderer cuts them out of the
// atlas frame and drops them onto the dais).
// Usage: node scripts/warden-kit.mjs → art/gen/boss_warden_01_idle_f01.png … f12.png + client/src/game/wardenChunks.json
import fs from 'node:fs';
import { PNG } from 'pngjs';

const SRC = 'art/gen/boss_warden_01.png';
export const IDLE_FRAMES = 12;
const RED = '9e4632'; // the eye + core colour in the sprite
const GLOW = ['7e3c2c', '8e412f', '9e4632', 'ae5038']; // dim → bright; all under content-check's saturation cap (≤ 0.70)
/** The legs: below the torso (row ≥ 36) between the fists (x 9…32); everything else is the upper body. */
const isLeg = (x, y) => y >= 36 && x >= 9 && x <= 32;

const src = PNG.sync.read(fs.readFileSync(SRC));
const { width: W, height: H } = src;
const hex = (d, i) => [0, 1, 2].map((c) => d[i + c].toString(16).padStart(2, '0')).join('');

for (let f = 0; f < IDLE_FRAMES; f++) {
  const phase = (f / IDLE_FRAMES) * 2 * Math.PI;
  const breath = (1 - Math.cos(phase)) / 2; // 0 at the loop's start, 1 half-way
  const bob = breath > 0.5 ? 1 : 0; // settles for the middle half of the loop
  const glow = GLOW[Math.min(GLOW.length - 1, Math.round(breath * (GLOW.length - 1)))];
  const out = new PNG({ width: W, height: H });
  out.data.fill(0);
  const put = (x, y, i) => {
    const j = (y * W + x) * 4;
    const red = hex(src.data, i) === RED;
    for (let c = 0; c < 3; c++) out.data[j + c] = red ? parseInt(glow.slice(c * 2, c * 2 + 2), 16) : src.data[i + c];
    out.data[j + 3] = 255;
  };
  for (let pass = 0; pass < 2; pass++) // legs first, the upper body over them
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (!src.data[i + 3] || isLeg(x, y) !== (pass === 0)) continue;
        const ty = pass === 0 ? y : y + bob;
        if (ty < H) put(x, ty, i);
      }
  fs.writeFileSync(`art/gen/boss_warden_01_idle_f${String(f + 1).padStart(2, '0')}.png`, PNG.sync.write(out));
}
// the dead Warden (boss-death-02): its red eye + core gone dark — the blocks switch to this frame as the light dies
{
  const dead = PNG.sync.read(fs.readFileSync(SRC));
  for (let i = 0; i < dead.data.length; i += 4) if (dead.data[i + 3] && hex(dead.data, i) === RED) [0x43, 0x31, 0x18].forEach((v, c) => (dead.data[i + c] = v));
  fs.writeFileSync('art/gen/boss_warden_01_dead.png', PNG.sync.write(dead));
}
const chunks = [];
const B = 4;
for (let y = 0; y < H; y += B)
  for (let x = 0; x < W; x += B)
    if ([0, 1, 2, 3].some((dy) => [0, 1, 2, 3].some((dx) => x + dx < W && y + dy < H && src.data[((y + dy) * W + x + dx) * 4 + 3]))) chunks.push([x, y]);
fs.writeFileSync('client/src/game/wardenChunks.json', JSON.stringify({ w: W, h: H, chunks }) + '\n');
console.log(`${chunks.length} crumble pieces → client/src/game/wardenChunks.json`);
console.log(`${IDLE_FRAMES} idle frames → art/gen/boss_warden_01_idle_f01…f${IDLE_FRAMES}.png`);
