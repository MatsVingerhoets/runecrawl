// olm-boss-room (owner 2026-11-13: "each will need their own flair … lets try the olm one first"): a FREE direction mock of
// the Olm room's back wall — RD's plain wall block (olm-wall-crystal-take1, came back without crystals) on the three panel
// spots, with the crystal clusters cut out of the whole-room concept (olm-room-edit1, far too loud as drawn) toned to the
// Great Olm's own crystal greens × DIM. A mock to judge the direction, not final art.
// FOOT=1 (owner on v1: "the crystals look very weird like their floating"): the clusters stand on the FLOOR at the foot of
// the wall with a ground shadow, in front of the plain blocks, instead of being pasted flat on the wall face.
// Usage: [FOOT=1] node scripts/olm-room-mock.mjs <out.png> [dim = 0.6]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const FOOT = !!process.env.FOOT;
const [out, dimArg = '0.6'] = process.argv.slice(2), DIM = +dimArg, D = 'art/gen/candidates/olm-room/';
const rd = (f) => PNG.sync.read(fs.readFileSync(f));
const inp = rd(D + 'olm-room-edit-input.png'), block = rd(D + 'olm-wall-crystal-take1-0.png'), con = rd(D + 'olm-room-edit1.png'), olm = rd('art/gen/boss_olm_01.png');
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b, isGreen = (p, i) => p.data[i + 1] > p.data[i] + 25 && p.data[i + 1] > p.data[i + 2] + 25;
const ramp = new Map();
for (let i = 0; i < olm.data.length; i += 4) if (olm.data[i + 3] > 200 && isGreen(olm, i)) { const k = (olm.data[i] << 16) | (olm.data[i + 1] << 8) | olm.data[i + 2]; ramp.set(k, (ramp.get(k) ?? 0) + 1); }
const greens = [...ramp.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => [k >> 16, (k >> 8) & 255, k & 255]).sort((a, b) => lum(...a) - lum(...b));
const after = new PNG({ width: 184, height: 128 }); inp.data.copy(after.data);
const SPOTS = [15, 60, 109], CLUSTERS = [[18, 27, 30, 38], [111, 35, 28, 33], [18, 27, 30, 38]]; // concept clusters 1, 3, 1 (x, y, w, h)
SPOTS.forEach((sx, n) => {
  PNG.bitblt(block, after, 0, 0, 32, 34, sx, 23);
  const [cx, cy, cw, ch] = CLUSTERS[n], flip = n === 2;
  const base = FOOT ? 72 : 23 + 34 + 2, ox = FOOT ? [-6, 2, 7][n] : 0; // FOOT: bottoms on the floor just below the wall, off the block centres
  if (FOOT) for (let y = -2; y <= 2; y++) { const half = Math.round((cw / 2 + 1) * Math.sqrt(1 - (y / 2.5) ** 2)); for (let x = -half; x <= half; x++) { const j = ((base - 2 + y) * 184 + sx + 16 + ox + x) * 4; for (let c = 0; c < 3; c++) after.data[j + c] = Math.round(after.data[j + c] * 0.55); } }
  let lo = 255, hi = 0; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const i = ((cy + y) * 184 + cx + x) * 4; if (isGreen(con, i)) { const l = lum(con.data[i], con.data[i + 1], con.data[i + 2]); lo = Math.min(lo, l); hi = Math.max(hi, l); } }
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = ((cy + y) * 184 + cx + x) * 4; if (!isGreen(con, i)) continue;
    const t = (lum(con.data[i], con.data[i + 1], con.data[i + 2]) - lo) / Math.max(1, hi - lo), c = greens[Math.min(greens.length - 1, Math.floor(t * greens.length))];
    const dx = sx + 16 + ox - Math.floor(cw / 2) + (flip ? cw - 1 - x : x), dy = base - ch + y; if (dy < 20 || dy > (FOOT ? 76 : 60)) continue;
    after.data.set([Math.round(c[0] * DIM), Math.round(c[1] * DIM), Math.round(c[2] * DIM), 255], (dy * 184 + dx) * 4);
  }
});
// the whole wall: the left half and its mirror, 3×
const K = 3, W = 368, H = 128, o = new PNG({ width: W * K, height: H * K });
for (let y = 0; y < H * K; y++) for (let x = 0; x < W * K; x++) { const X = Math.floor(x / K), sx = X < 184 ? X : 367 - X, i = (Math.floor(y / K) * 184 + sx) * 4; after.data.copy(o.data, (y * W * K + x) * 4, i, i + 4); }
fs.writeFileSync(out, PNG.sync.write(o)); console.log('→', out);
