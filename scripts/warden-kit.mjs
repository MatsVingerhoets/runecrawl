// Boss-teleport 5 (owner, 2026-09-30: "the warden should have an idle animation"): the Warden's idle loop, derived from
// the approved sprite boss_warden_01 (never re-generated, so the frames always match it). A heavy stone breath:
//   - the upper body (head, torso, arms and fists) settles 1 authored px (2 screen px) and rises again; the legs stay
//     planted, the torso overlaps their top row so no gap opens at the waist
//   - the red eye and the chest core pulse dim → bright → dim with the breath, like the power inside it
// 12 frames at 6 fps = a 2-s loop.
// Also writes the dead frame and the death pieces (see below).
// Usage: node scripts/warden-kit.mjs → art/gen/boss_warden_01_idle_f01…f12.png, boss_warden_01_dead.png,
// boss_warden_01{,_dead}_p_<chunk>.png + client/src/game/wardenChunks.json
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
// The death pieces (boss-death-02). The body breaks into large CHUNKS (base = legs + feet, torso, armL, armR, head —
// mirrors deathSection / deathChunk in client/src/game/roomKit.ts). Assigning whole 4 × 4 blocks to chunks let a block
// on an arm's inner edge carry a few of the torso's outline pixels off with the arm (owner, 2026-09-30: "a couple of
// pixels of the body hang on the arms but are not connected"), so the split is made PER PIXEL: each pixel starts in its
// block's chunk, then every piece of a chunk that is not 4-connected to the chunk's main body moves to the chunk it
// actually touches. Each chunk gets its own image (lit + dead) holding only its pixels; the JSON lists every block ×
// chunk that has a pixel in it as [x, y, chunk index], and the renderer cuts each block out of its chunk's image.
const NAMES = ['base', 'torso', 'armL', 'armR', 'head'];
const blockChunk = (x, y) => {
  const ax = x - (x % 4), ay = y - (y % 4), cx = ax + 2;
  if (ay >= 36 && cx >= 9 && cx <= 33) return 0;
  if (ay >= 12 && cx < 10) return 2;
  if (ay >= 12 && cx > 32) return 3;
  if (ay < 12) return 4;
  return 1;
};
const opaque = (x, y) => x >= 0 && y >= 0 && x < W && y < H && src.data[(y * W + x) * 4 + 3] > 0;
const owner = new Int8Array(W * H).fill(-1);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (opaque(x, y)) owner[y * W + x] = blockChunk(x, y);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
for (let pass = 0, moved = 1; pass < 6 && moved; pass++) {
  moved = 0;
  for (let c = 0; c < NAMES.length; c++) {
    const seen = new Uint8Array(W * H), comps = [];
    for (let i = 0; i < W * H; i++) {
      if (owner[i] !== c || seen[i]) continue;
      const comp = [i];
      seen[i] = 1;
      for (let k = 0; k < comp.length; k++) {
        const x = comp[k] % W, y = (comp[k] / W) | 0;
        for (const [dx, dy] of N4) { const j = (y + dy) * W + x + dx; if (opaque(x + dx, y + dy) && owner[j] === c && !seen[j]) { seen[j] = 1; comp.push(j); } }
      }
      comps.push(comp);
    }
    comps.sort((a, b) => b.length - a.length);
    for (const comp of comps.slice(1)) { // a stray bit: give it to the chunk it touches most
      const votes = new Map();
      for (const i of comp) { const x = i % W, y = (i / W) | 0; for (const [dx, dy] of N4) { const o = opaque(x + dx, y + dy) ? owner[(y + dy) * W + x + dx] : -1; if (o >= 0 && o !== c) votes.set(o, (votes.get(o) ?? 0) + 1); } }
      const to = [...votes].sort((a, b) => b[1] - a[1])[0]?.[0];
      if (to !== undefined) { for (const i of comp) owner[i] = to; moved += comp.length; }
    }
  }
}
const dead = PNG.sync.read(fs.readFileSync('art/gen/boss_warden_01_dead.png'));
for (const [c, name] of NAMES.entries()) for (const [img, file] of [[src, `boss_warden_01_p_${name}`], [dead, `boss_warden_01_dead_p_${name}`]]) {
  const out = new PNG({ width: W, height: H });
  out.data.fill(0);
  for (let i = 0; i < W * H; i++) if (owner[i] === c) for (let k = 0; k < 4; k++) out.data[i * 4 + k] = img.data[i * 4 + k];
  fs.writeFileSync(`art/gen/${file}.png`, PNG.sync.write(out));
}
const chunks = [];
const B = 4;
for (let y = 0; y < H; y += B)
  for (let x = 0; x < W; x += B)
    for (let c = 0; c < NAMES.length; c++)
      if ([0, 1, 2, 3].some((dy) => [0, 1, 2, 3].some((dx) => x + dx < W && y + dy < H && owner[(y + dy) * W + x + dx] === c))) chunks.push([x, y, c]);
fs.writeFileSync('client/src/game/wardenChunks.json', JSON.stringify({ w: W, h: H, names: NAMES, chunks }) + '\n');
console.log(`${chunks.length} crumble pieces in ${NAMES.length} chunks → client/src/game/wardenChunks.json + art/gen/boss_warden_01{,_dead}_p_*.png`);
console.log(`${IDLE_FRAMES} idle frames → art/gen/boss_warden_01_idle_f01…f${IDLE_FRAMES}.png`);
