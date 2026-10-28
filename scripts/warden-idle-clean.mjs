// board-hd-08 item 3: cleans RD's Warden idle (PROMPTS row 103, art/gen/candidates/warden/warden-idle-take1-0.png, 2 × 4
// sheet of 112 × 104). Owner 2026-10-28: "looks good it just needs cleanup. like make the frames a bit smoother, remove the
// mouth animation".
//  1. mouth: RD opens a dark slit in the grey face under the eye (x 49–60, y 28–38). Every frame gets the still's face
//     there instead, moved by that frame's head offset (measured on the headdress), so the head still breathes, the mouth
//     stays shut.
//  2. smoother: RD redraws details every frame (the shimmer). A pixel that differs from its two neighbouring frames while
//     those agree takes their value (looped, until nothing changes) — real motion lasts more than one frame and stays.
// Only RD's and the still's own pixels are used. → art/gen/boss_warden_02_idle_f0…f7 (112 × 104, the sprite at (12, 12)
// as in the input) + client/public/art/warden-idle-clean-sheet.png (2 × 4, for the preview page).
// node scripts/warden-idle-clean.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const W = 112, H = 104, N = 8;
const sheet = PNG.sync.read(fs.readFileSync('art/gen/candidates/warden/warden-idle-take1-0.png'));
const still = PNG.sync.read(fs.readFileSync('art/gen/candidates/warden/warden-anim-in.png'));
const frames = Array.from({ length: N }, (_, f) => { const o = new PNG({ width: W, height: H }); PNG.bitblt(sheet, o, (f % 2) * W, Math.floor(f / 2) * H, W, H, 0, 0); return o; });
const get = (p, x, y) => (x < 0 || y < 0 || x >= W || y >= H ? [0, 0, 0, 0] : [...p.data.slice((y * W + x) * 4, (y * W + x) * 4 + 4)]);
const key = (c) => (c[3] > 127 ? c.slice(0, 3).join() : '0');
const set = (p, x, y, c) => p.data.set(c, (y * W + x) * 4);

// 1. the head's offset per frame: the shift of the still's headdress (x 36–76, y 8–27) that matches best
const HEAD = { x0: 36, x1: 76, y0: 8, y1: 27 }, MOUTH = { x0: 49, x1: 60, y0: 28, y1: 38 };
const headShift = frames.map((fr) => {
  let best = { score: -1, dx: 0, dy: 0 };
  for (let dy = -3; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) {
    let score = 0;
    for (let y = HEAD.y0; y <= HEAD.y1; y++) for (let x = HEAD.x0; x <= HEAD.x1; x++) if (key(get(fr, x, y)) === key(get(still, x - dx, y - dy))) score++;
    if (score > best.score) best = { score, dx, dy };
  }
  return best;
});
frames.forEach((fr, f) => {
  const { dx, dy } = headShift[f];
  for (let y = MOUTH.y0; y <= MOUTH.y1; y++) for (let x = MOUTH.x0; x <= MOUTH.x1; x++) set(fr, x + dx, y + dy, get(still, x, y));
});

// 2. single-frame flicker → the value of the frames around it
let fixed = 0, pass = 0;
for (let changed = true; changed && pass < 6; pass++) {
  changed = false;
  for (let f = 0; f < N; f++) {
    const prev = frames[(f + N - 1) % N], cur = frames[f], next = frames[(f + 1) % N];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = get(prev, x, y), n = get(next, x, y);
      if (key(p) === key(n) && key(get(cur, x, y)) !== key(p)) { set(cur, x, y, p); fixed++; changed = true; }
    }
  }
}

const out = new PNG({ width: W * 2, height: H * 4 });
frames.forEach((fr, f) => {
  fs.writeFileSync(`art/gen/boss_warden_02_idle_f${f}.png`, PNG.sync.write(fr));
  PNG.bitblt(fr, out, 0, 0, W, H, (f % 2) * W, Math.floor(f / 2) * H);
});
fs.writeFileSync('client/public/art/warden-idle-clean-sheet.png', PNG.sync.write(out));
const steps = frames.map((a, f) => { const b = frames[(f + 1) % N]; let n = 0; for (let i = 0; i < a.data.length; i += 4) if (key([...a.data.slice(i, i + 4)]) !== key([...b.data.slice(i, i + 4)])) n++; return n; });
console.log(`head offsets ${headShift.map((s) => `${s.dx},${s.dy}`).join(' ')}; ${fixed} flicker px settled in ${pass} passes; changed px per step ${steps.join(' ')}`);
