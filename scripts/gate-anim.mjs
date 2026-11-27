// sys-15b gate unlock (owner 2026-11-27: the RD takes are "pretty shit", "try each by yourself"): every gate animation
// made here from OUR sprites, pixel by pixel — same sheet layout as RD's (8 frames of 64×64, 4 per row), so the board
// code is unchanged. The RD gate shatters were the loose reference for the motion (emblem first, then the panel bursts
// into shards that fall and fade).
//   shatter: the barrier frame (sheet f000 + emblem) centred; the emblem flashes, cracks run out of it (the borders of
//            the pieces), the panel brightens, then the pieces burst outward, fall and fade, with a few flying specks.
//   glow:    the icon at (8,8), never moved or reshaped: only its accent (veins / eye / bones) brightens and pulses, a
//            soft halo breathes round the stone and two sparks rise.
//   break:   the Null Shard shakes, its veins flare, it splits into pieces along them that fly apart, fall and fade.
// usage: node scripts/gate-anim.mjs   → art/gen/gate_mine_*_v1.png
import fs from 'node:fs';
import { PNG } from 'pngjs';
const VERSION = process.env.V ?? 'v2';
// owner 2026-11-27 "all animations look fast, slow them down": 16 frames (4×4 sheet) instead of 8, same fps on the board, so twice as long and just as smooth
const N = 16;
const read = (f) => PNG.sync.read(fs.readFileSync(f));
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul((b | 0) + 0x7f4a7c15, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const hex = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const img = (w, h) => ({ w, h, d: new Float32Array(w * h * 4) }); // straight alpha, 0…255
const fromPng = (p) => { const m = img(p.width, p.height); for (let i = 0; i < p.data.length; i++) m.d[i] = p.data[i]; return m; };
const get = (m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h ? [0, 0, 0, 0] : Array.from(m.d.slice((y * m.w + x) * 4, (y * m.w + x) * 4 + 4)));
const blend = (m, x, y, [r, g, b, a]) => { // "over"
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= m.w || y >= m.h || a <= 0) return;
  const i = (y * m.w + x) * 4, A = a / 255, B = m.d[i + 3] / 255, o = A + B * (1 - A);
  for (let k = 0; k < 3; k++) m.d[i + k] = (([r, g, b][k] * A + m.d[i + k] * B * (1 - A)) / o);
  m.d[i + 3] = o * 255;
};
const sheet = () => img(256, 64 * (N / 4));
const putFrame = (s, f, m, ox, oy) => { const fx = (f % 4) * 64, fy = Math.floor(f / 4) * 64; for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) { const p = get(m, x, y); if (p[3] > 0 && x + ox >= 0 && x + ox < 64 && y + oy >= 0 && y + oy < 64) blend(s, fx + x + ox, fy + y + oy, p); } };
const save = (s, name) => { const p = new PNG({ width: s.w, height: s.h }); for (let i = 0; i < s.d.length; i++) p.data[i] = Math.max(0, Math.min(255, Math.round(s.d[i]))); fs.writeFileSync(`art/gen/${name}`, PNG.sync.write(p)); console.log(name); };

// ---------- shatter ----------
const CROP = { h: { x: 14, y: 0 }, v: { x: 0, y: 4 } }, FRAME = { h: [48, 44], v: [44, 64] };
const TONE = { vault: { hot: hex(0xfff1c4), glow: hex(0xffc24a), spark: hex(0xffe08a) }, crypt: { hot: hex(0xf4f4f8), glow: hex(0xb8bcc8), spark: hex(0xe6e6ee) } };
function shatter(kind, o) {
  const [w, h] = FRAME[o], B = img(w, h), base = fromPng(read(`art/gen/barrier_sheet_${kind}_${o}_f000.png`)), em = fromPng(read(`art/gen/barrier_emblem_${kind}_${o}.png`));
  for (let y = 0; y < base.h; y++) for (let x = 0; x < base.w; x++) blend(B, x + CROP[o].x, y + CROP[o].y, get(base, x, y));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) blend(B, x, y, get(em, x, y));
  const isEm = (x, y) => get(em, x, y)[3] > 40;
  const opaque = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (get(B, x, y)[3] > 8) opaque.push([x, y]);
  const cx = opaque.reduce((s, p) => s + p[0], 0) / opaque.length, cy = (() => { const e = opaque.filter(([x, y]) => isEm(x, y)); return e.reduce((s, p) => s + p[1], 0) / e.length; })();
  // pieces: seeds on two rings round the emblem (+ one in it), each opaque pixel joins its nearest seed
  const seeds = [], seedN = 8; // no seed in the emblem: it splits with the panel
  for (let i = 0; i < seedN; i++) { const a = (i / seedN) * Math.PI * 2 + hash(i, 1) * 0.6, r = (i % 2 ? 0.35 : 0.8) * Math.max(w, h) * 0.42 * (0.8 + 0.4 * hash(i, 2)); seeds.push([cx + Math.cos(a) * r * (o === 'h' ? 0.6 : 1), cy + Math.sin(a) * r * (o === 'v' ? 0.7 : 1)]); }
  const owner = new Map(); for (const [x, y] of opaque) { let best = 0, bd = Infinity; seeds.forEach(([sx, sy], k) => { const d = (x - sx) ** 2 + (y - sy) ** 2 + hash(x * 31 + y, k) * 6; if (d < bd) { bd = d; best = k; } }); owner.set(`${x},${y}`, best); }
  const own = (x, y) => owner.get(`${x},${y}`);
  const crack = new Set(opaque.filter(([x, y]) => [[1, 0], [0, 1]].some(([dx, dy]) => { const n = own(x + dx, y + dy); return n !== undefined && n !== own(x, y); })).map(([x, y]) => `${x},${y}`));
  const far = Math.max(...opaque.map(([x, y]) => Math.hypot(x - cx, y - cy)));
  const T = TONE[kind], s = sheet(), ox = Math.round((64 - w) / 2), oy = Math.round((64 - h) / 2);
  const pieces = seeds.map((sd, k) => { const px = opaque.filter(([x, y]) => own(x, y) === k); const mx = px.reduce((a, p) => a + p[0], 0) / (px.length || 1), my = px.reduce((a, p) => a + p[1], 0) / (px.length || 1); const dx = mx - cx, dy = my - cy, l = Math.hypot(dx, dy) || 1; return { px, ux: dx / l, uy: dy / l, sp: 0.7 + 0.6 * hash(k, 5), drop: 0.8 + 0.5 * hash(k, 6) }; });
  // frames 0-2: intact → emblem flash + cracks run → whole panel lit; 3-7: the burst
  const PRE = 6; // frames 0…5: intact → the emblem flashes and the cracks run → the whole panel lit; then the burst
  for (let f = 0; f < N; f++) {
    const m = img(w, h + 20);
    if (f < PRE) {
      const u = f / (PRE - 1), reach = 1.05 * smooth(Math.max(0, u - 0.15) / 0.75), lit = 0.3 * smooth(u), flash = f === 0 ? 0 : 0.8 * Math.max(0.35, 1 - Math.abs(u - 0.3) * 2);
      for (const [x, y] of opaque) {
        let p = get(B, x, y);
        if (isEm(x, y)) p = [...mix(p.slice(0, 3), T.hot, flash), p[3]];
        else p = [...mix(p.slice(0, 3), T.glow, lit), Math.min(255, p[3] * (1 + lit))];
        const d = Math.hypot(x - cx, y - cy) / far;
        if (crack.has(`${x},${y}`) && d < reach) p = [...T.hot, 255];
        else if (d < reach && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => crack.has(`${x + a},${y + b}`))) p = [...mix(p.slice(0, 3), T.glow, 0.6), Math.max(p[3], 200)];
        blend(m, x, y, p);
      }
    } else {
      const t = (f - PRE + 1) / (N - PRE); // just over 0 … 1
      const fade = 1 - smooth((t - 0.35) / 0.65);
      for (const pc of pieces) {
        const dx = pc.ux * (4 + 16 * t) * pc.sp, dy = pc.uy * (3 + 12 * t) * pc.sp - 4 * t + 26 * t * t * pc.drop;
        for (const [x, y] of pc.px) { const p = get(B, x, y), edge = crack.has(`${x},${y}`); const c = edge ? [...mix(p.slice(0, 3), T.hot, 0.9 * (1 - t)), Math.max(p[3], 230 * (1 - t))] : p; blend(m, x + dx, y + dy, [c[0], c[1], c[2], c[3] * fade]); }
      }
      // specks thrown off the breaks, faster than the pieces
      [...crack].filter((_, i) => i % 5 === 0).forEach((k, i) => {
        const [x, y] = k.split(',').map(Number), a = Math.atan2(y - cy, x - cx) + (hash(i, 9) - 0.5), v = 8 + 14 * hash(i, 10);
        const al = 1 - smooth((t - 0.2) / 0.6);
        if (al > 0) blend(m, x + Math.cos(a) * v * t, y + Math.sin(a) * v * t + 14 * t * t, [...(i % 3 ? T.spark : T.hot), 255 * al]);
      });
      if (f === PRE || f === PRE + 1) for (let a = 0; a < 12; a++) blend(m, cx + Math.cos(a / 12 * Math.PI * 2) * 4, cy + Math.sin(a / 12 * Math.PI * 2) * 4, [...T.hot, f === PRE ? 200 : 90]); // the burst's flash ring
    }
    putFrame(s, f, m, ox, oy);
  }
  save(s, `gate_mine_barrier_shatter_${kind}_${o}_${VERSION}.png`);
}

// ---------- glow ----------
const GLOW = {
  rune_vault: { icon: 'ui_item_rune_vault_01', accent: ([r, g, b]) => r > 150 && r - b > 70 && g > 60, hot: hex(0xfff0b0), glow: hex(0xff9a2e) },
  null_shard: { icon: 'ui_item_null_shard_01', accent: ([r, g, b]) => b > 150 && b - r > 15 && r + g + b > 420, hot: hex(0xffffff), glow: hex(0x9fd8ff) },
  rune_bone: { icon: 'ui_item_rune_bone_01', accent: ([r, g, b]) => r > 160 && g > 160 && b > 150 && Math.max(r, g, b) - Math.min(r, g, b) < 40, hot: hex(0xffffff), glow: hex(0xf0e6c8) },
};
const dist = (mask, w, h, R) => { // distance (chessboard, up to R) to the nearest mask pixel
  const d = new Array(w * h).fill(Infinity);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[y * w + x]) d[y * w + x] = 0;
  for (let r = 1; r <= R; r++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x] === Infinity) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (d[(y + j) * w + x + i] === r - 1 && x + i >= 0 && y + j >= 0 && x + i < w && y + j < h) d[y * w + x] = r; }
  return d;
};
function glow(name) {
  const G = GLOW[name], I = fromPng(read(`client/public/art/ui/${G.icon}.png`)), w = I.w, h = I.h, P = 8;
  const W = w + 2 * P, H = h + 2 * P, acc = new Array(W * H).fill(false), sil = new Array(W * H).fill(false);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = get(I, x, y); if (p[3] > 128) { sil[(y + P) * W + x + P] = true; if (G.accent(p)) acc[(y + P) * W + x + P] = true; } }
  const dA = dist(acc, W, H, 3), dS = dist(sil, W, H, 4);
  const accPts = []; for (let i = 0; i < W * H; i++) if (acc[i]) accPts.push([i % W, Math.floor(i / W)]);
  const top = Math.min(...accPts.map((p) => p[1])), mx = accPts.reduce((s, p) => s + p[0], 0) / accPts.length;
  const s = sheet();
  for (let f = 0; f < N; f++) {
    const p = 0.5 - 0.5 * Math.cos((2 * Math.PI * f) / N), m = img(W, H); // 0 → 1 → 0 over the loop
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (sil[i]) {
        let c = get(I, x - P, y - P);
        if (acc[i]) c = [...mix(c.slice(0, 3), G.hot, 0.25 + 0.6 * p), c[3]];
        else if (dA[i] <= 2) c = [...mix(c.slice(0, 3), G.glow, (0.35 * p) / dA[i]), c[3]];
        blend(m, x, y, c);
      } else if (dS[i] <= 3) blend(m, x, y, [...G.glow, 255 * (0.08 + 0.3 * p) * (1 - (dS[i] - 1) / 3)]); // the halo breathing round the stone
    }
    for (let k = 0; k < 2; k++) { // two sparks rising off the accent, one after the other
      const u = ((f + k * N / 2) % N) / N, x = mx + (k ? 5 : -4) + Math.round(Math.sin(u * 6) * 1), y = top - 2 - u * 14;
      blend(m, x, y, [...G.hot, 255 * (1 - u)]); if (u < 0.5) blend(m, x, y + 1, [...G.glow, 160 * (1 - u)]);
    }
    putFrame(s, f, m, 8 - P, 8 - P);
  }
  save(s, `gate_mine_${name}_glow_${VERSION}.png`);
}

// ---------- the failed Null Shard ----------
function breakShard() {
  const G = GLOW.null_shard, I = fromPng(read(`client/public/art/ui/${G.icon}.png`)), w = I.w, h = I.h;
  const opaque = [], veins = new Set(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = get(I, x, y); if (p[3] > 128) { opaque.push([x, y]); if (G.accent(p)) veins.add(`${x},${y}`); } }
  const cx = opaque.reduce((a, p) => a + p[0], 0) / opaque.length, cy = opaque.reduce((a, p) => a + p[1], 0) / opaque.length;
  const seeds = [[cx - 9, cy - 6], [cx + 9, cy - 5], [cx - 8, cy + 8], [cx + 8, cy + 8], [cx, cy]];
  const own = new Map(opaque.map(([x, y]) => { let b = 0, bd = Infinity; seeds.forEach(([sx, sy], k) => { const d = (x - sx) ** 2 + (y - sy) ** 2 + (veins.has(`${x},${y}`) ? 0 : hash(x * 7 + y, k) * 10); if (d < bd) { bd = d; b = k; } }); return [`${x},${y}`, b]; }));
  const seam = new Set(opaque.filter(([x, y]) => [[1, 0], [0, 1]].some(([a, b]) => own.has(`${x + a},${y + b}`) && own.get(`${x + a},${y + b}`) !== own.get(`${x},${y}`))).map(([x, y]) => `${x},${y}`));
  const s = sheet();
  const PRE = 7; // frames 0…6: it shakes harder and its veins heat up; 6 = the seams flare; then it flies apart
  for (let f = 0; f < N; f++) {
    const m = img(64, 64);
    if (f < PRE) {
      const shake = f === 0 ? 0 : (f % 2 ? 1 : -1) * (f > 3 ? 1 : 0) + (f % 2 && f <= 3 ? 0 : 0), heat = 0.2 + 0.8 * (f / (PRE - 1));
      for (const [x, y] of opaque) { let c = get(I, x, y); const k = `${x},${y}`; if (veins.has(k)) c = [...mix(c.slice(0, 3), G.hot, heat), c[3]]; if (f === PRE - 1 && seam.has(k)) c = [...G.hot, 255]; blend(m, x + 8 + shake, y + 8, c); }
    } else {
      const t = (f - PRE + 1) / (N - PRE), fade = 1 - smooth((t - 0.3) / 0.7);
      seeds.forEach(([sx, sy], k) => {
        const dx = sx - cx, dy = sy - cy, l = Math.hypot(dx, dy) || 1, ux = k === 4 ? 0 : dx / l, uy = k === 4 ? 0.3 : dy / l;
        const ox = ux * (4 + 12 * t), oy = uy * (3 + 8 * t) - 2 * t + 20 * t * t;
        for (const [x, y] of opaque) if (own.get(`${x},${y}`) === k) { const c = get(I, x, y); blend(m, x + 8 + ox, y + 8 + oy, [c[0], c[1], c[2], c[3] * fade]); }
      });
      [...seam].filter((_, i) => i % 3 === 0).forEach((key, i) => { const [x, y] = key.split(',').map(Number), a = Math.atan2(y - cy, x - cx) + (hash(i, 3) - 0.5), v = 10 + 10 * hash(i, 4), al = 1 - smooth(t / 0.7); if (al > 0) blend(m, x + 8 + Math.cos(a) * v * t, y + 8 + Math.sin(a) * v * t + 10 * t * t, [...(i % 2 ? G.glow : G.hot), 255 * al]); });
    }
    putFrame(s, f, m, 0, 0);
  }
  save(s, `gate_mine_null_shard_break_${VERSION}.png`);
}

for (const [k, o] of [['vault', 'h'], ['vault', 'v'], ['crypt', 'h'], ['crypt', 'v']]) shatter(k, o);
for (const n of Object.keys(GLOW)) glow(n);
breakShard();
