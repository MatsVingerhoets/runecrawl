// board-hd-08 item 2 (owner 2026-10-28, loop C "looks glitchy"): smooths the RD brazier loop from scripts/boss-brazier-rd.mjs
// (boss_brazier_03_rd_f0 … f7) into boss_brazier_03_sm_f0 … f15. RD drew the 8 frames independently (100–150 of the fire's
// pixels change every frame, the coal bed re-rolls each time), so:
//  1. coals: the bed's lower rows (17–21) are the still's; rows 11–16 keep only RD's flame pixels, other pixels the still's;
//  2. order: the 8 frames go in the cycle with the fewest changed pixels per step (searched, frame 0 first);
//  3. in-betweens: between each pair a frame where the lower half of the changed pixels has already moved on, so the
//     flame grows and falls from its base instead of popping;
//  4. embers: a few of the still's coal-bed reds glow one tone up, each on its own slow phase.
//  5. RD's near-white spark (255,241,184) becomes its orange spark tone (owner: "the white pixels in 2 frames").
// Only the still's and RD's own colours are used. node scripts/boss-brazier-smooth.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const N = 8, W = 28, H = 37;
const rd = Array.from({ length: N }, (_, f) => PNG.sync.read(fs.readFileSync(`art/gen/boss_brazier_03_rd_f${f}.png`)));
const still = PNG.sync.read(fs.readFileSync('art/gen/candidates/anim/brazier_anim_in48.png')); // the still padded to 48, at (10, 6)
const sp = (x, y) => { const i = ((y + 5) * 48 + x + 10) * 4; return [...still.data.slice(i, i + 4)]; }; // same crop as boss-brazier-rd.mjs
const get = (p, x, y) => { const i = (y * W + x) * 4; return [...p.data.slice(i, i + 4)]; };
const key = (c) => (c[3] ? c.slice(0, 3).join() : '0');
const FLAME = new Set(['174,80,56', '165,63,42', '138,122,68', '255,241,184', '232,118,42', '247,168,56']); // reds, gold core, RD's spark tones
const RED = [174, 80, 56, 255], DEEP = [165, 63, 42, 255];

// 1. steady coals
const base = rd.map((p) => {
  const o = new PNG({ width: W, height: H });
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const r = get(p, x, y), s = sp(x, y);
      const c = y >= 17 && y <= 21 ? s : y >= 11 && y <= 16 && !FLAME.has(key(r)) && !FLAME.has(key(s)) ? s : r;
      o.data.set(key(c) === '255,241,184' ? [247, 168, 56, 255] : c, (y * W + x) * 4);
    }
  return o;
});
// 2. the smoothest cycle
const diff = (a, b) => { let n = 0; for (let i = 0; i < a.data.length; i += 4) if (key([...a.data.slice(i, i + 4)]) !== key([...b.data.slice(i, i + 4)])) n++; return n; };
const D = base.map((a) => base.map((b) => diff(a, b)));
let best = { cost: Infinity, order: [] };
const search = (order, rest) => {
  if (!rest.length) {
    const steps = order.map((v, i) => D[v][order[(i + 1) % N]]);
    const cost = steps.reduce((s, v) => s + v, 0) + Math.max(...steps);
    if (cost < best.cost) best = { cost, order };
    return;
  }
  rest.forEach((r) => search([...order, r], rest.filter((q) => q !== r)));
};
search([0], [1, 2, 3, 4, 5, 6, 7]);
// 3. in-betweens: the changed pixels' lower half moves first
const tween = (a, b) => {
  const o = new PNG({ width: W, height: H }); a.data.copy(o.data);
  const ys = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (key(get(a, x, y)) !== key(get(b, x, y))) ys.push(y);
  ys.sort((p, q) => p - q);
  const mid = ys[Math.floor(ys.length / 2)] ?? H;
  for (let y = mid; y < H; y++) for (let x = 0; x < W; x++) o.data.set(get(b, x, y), (y * W + x) * 4);
  return o;
};
const frames = best.order.flatMap((v, i) => [base[v], tween(base[v], base[best.order[(i + 1) % N]])]);
// 4. embers: the still's bed reds, each one tone up for a quarter of the loop on its own phase
const embers = [];
for (let y = 17; y <= 21; y++) for (let x = 0; x < W; x++) if (key(sp(x, y)) === key(DEEP) || key(sp(x, y)) === key(RED)) embers.push([x, y]);
const F = frames.length;
frames.forEach((o, f) => embers.forEach(([x, y], e) => {
  const lit = ((f + e * 5) % F) < F / 4;
  if (lit) o.data.set(key(sp(x, y)) === key(DEEP) ? RED : [247, 168, 56, 255], (y * W + x) * 4);
}));
const strip = new PNG({ width: W * F, height: H });
frames.forEach((o, f) => {
  fs.writeFileSync(`art/gen/boss_brazier_03_sm_f${f}.png`, PNG.sync.write(o));
  PNG.bitblt(o, strip, 0, 0, W, H, f * W, 0);
});
fs.writeFileSync('client/public/art/brazier-sm-frames.png', PNG.sync.write(strip));
const steps = frames.map((o, f) => diff(o, frames[(f + 1) % F]));
console.log(`order ${best.order.join(',')}; ${embers.length} embers; changed pixels per step ${steps.join(' ')} (RD loop: ${D.map((r, i) => r[(i + 1) % N]).join(' ')})`);
