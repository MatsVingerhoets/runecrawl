// Portal kit ticket 1 (art/PORTAL.md, owner brief 2026-09-30): ONE reusable, theme-neutral animated portal — a rune
// ring lying on the floor with a swirling opening, seen from straight above. Built from four layers (so it can be
// recoloured / reused), composited into one loop:
//   1 ground contact — a thin, semi-transparent dark ring on the floor (anchors it on any floor, no drop shadow)
//   2 rune ring     — a slate-violet rim, lit upper-left / shaded lower-right like the kit, eight neutral rune notches
//                     (no culture's script); a light travels around them once per loop
//   3 centre        — a two-armed spiral of magical energy, quantised to 6 tones with an ordered dither; turns half a
//                     turn every 8 frames (two-fold symmetric → seamless)
//   4 glow          — a few semi-transparent pixels just outside the rim, breathing once per loop
// 28 × 28 authored (24-px ring + 2 px of glow each side) → 56 × 56 on screen; 16 frames at 8 fps = a 2-s loop (the
// swirl repeats every 8 frames = 1 s). Palette: muted blue / violet / teal + one pale highlight, no theme colours.
// Usage: node scripts/portal-kit.mjs → art/gen/portal_01_f00.png … portal_01_f15.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

export const PORTAL = {
  outline: '#17152a', // dark neutral navy-violet: sits on sandstone, moss or crimson floors alike
  contact: '#120f1f',
  rim: '#4a5080', rimLit: '#6a73a6', rimShade: '#353a5e', // one step lighter than the first take: a dark rim sank into dark floors
  rune: '#5d93b8', runeLit: '#8fd0dc', runePeak: '#c9ecef',
  swirl: ['#2e2660', '#3f3b86', '#4f68a8', '#6390bf', '#8cc7d6', '#c4ecef'], // violet → blue → teal → pale cyan (lifted: the first take read as a dark hole)
  glow: '#5d93b8',
};
const S = 28, C = (S - 1) / 2, R_OUT = 11.6, R_IN = 8.8, FRAMES = 16;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function frame(f) {
  const png = new PNG({ width: S, height: S });
  const put = (x, y, hex, a = 255) => {
    const o = (y * S + x) * 4, [r, g, b] = rgb(hex), k = a / 255, ka = png.data[o + 3] / 255;
    const out = k + ka * (1 - k); // "over" onto what is already there (the contact ring under the glow)
    if (out <= 0) return;
    for (const [i, v] of [[0, r], [1, g], [2, b]]) png.data[o + i] = Math.round((v * k + png.data[o + i] * ka * (1 - k)) / out);
    png.data[o + 3] = Math.round(out * 255);
  };
  const phase = (2 * Math.PI * (f % 8)) / 8; // centre: 8 frames per half turn
  const loop = (2 * Math.PI * f) / FRAMES; // ring light + glow: once per 16 frames
  const lit = Math.floor((f / FRAMES) * 8); // which rune carries the travelling light
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = x - C, dy = y - C, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
    // 1 ground contact + 4 glow, outside the rim
    if (r > R_OUT && r <= R_OUT + 1.6) put(x, y, PORTAL.contact, 90);
    if (r > R_OUT && r <= R_OUT + 2.4) {
      const breathe = 0.5 + 0.5 * Math.sin(loop);
      const a = (r <= R_OUT + 1.2 ? 0.55 : 0.25) * (0.35 + 0.65 * breathe);
      if (a > 0.08) put(x, y, PORTAL.glow, Math.round(255 * a));
      continue;
    }
    if (r > R_OUT) continue;
    // 2 rune ring
    if (r > R_OUT - 0.9 || (r > R_IN && r <= R_IN + 0.7)) { put(x, y, PORTAL.outline); continue; }
    if (r > R_IN) {
      const side = dx + dy; // kit lighting: upper-left lit, lower-right shaded
      put(x, y, side < -3 ? PORTAL.rimLit : side > 3 ? PORTAL.rimShade : PORTAL.rim);
      const k = Math.round(((th + Math.PI) / (2 * Math.PI)) * 8) % 8; // nearest of eight notches
      const off = Math.abs(th + Math.PI - (k * 2 * Math.PI) / 8);
      if (Math.min(off, 2 * Math.PI - off) * r < 0.75 && r > R_IN + 0.8 && r < R_OUT - 1.0) {
        put(x, y, k === lit ? PORTAL.runePeak : (k + 1) % 8 === lit ? PORTAL.runeLit : PORTAL.rune);
      }
      continue;
    }
    // 3 centre: two-armed spiral, darker toward the rim, brightest in the eye
    const arm = 0.5 + 0.5 * Math.sin(2 * th - 1.05 * r + phase);
    const depth = 1 - r / R_IN;
    const v = arm * 0.66 + depth * 0.5 + (BAYER[(y % 4) * 4 + (x % 4)] - 0.5) * 0.16;
    const tone = Math.max(0, Math.min(PORTAL.swirl.length - 2, Math.floor(v * (PORTAL.swirl.length - 1))));
    put(x, y, r < 1.3 && f % 8 < 4 ? PORTAL.swirl[5] : PORTAL.swirl[tone]); // the pale eye flickers half the time
  }
  return png;
}

fs.mkdirSync('art/gen', { recursive: true });
for (let f = 0; f < FRAMES; f++) fs.writeFileSync(`art/gen/portal_01_f${String(f).padStart(2, '0')}.png`, PNG.sync.write(frame(f)));
console.log(`wrote portal_01_f00…f${FRAMES - 1} (${S}×${S} authored, ${FRAMES} frames)`);
