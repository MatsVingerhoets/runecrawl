// Portal kit ticket 1 (art/PORTAL.md, owner brief 2026-09-30): ONE reusable, theme-neutral animated portal — a rune
// ring lying on the floor with a swirling opening, seen from straight above. Built from four layers (so it can be
// recoloured / reused), composited into one loop:
//   1 shadow        — a soft oval on the floor under the portal (owner: the portal floats up and down, the shadow shows
//                     it): smaller and fainter when the portal is high, larger and darker as it sinks back
//   2 rune ring     — a dusky purple rim, lit upper-left / shaded lower-right like the kit, eight neutral rune notches
//                     (no culture's script); a light travels around them once per loop
//   3 centre        — a two-armed spiral of magical energy, quantised to 6 tones with an ordered dither; turns half a
//                     turn every 8 frames (two-fold symmetric → seamless)
//   4 glow          — a few semi-transparent pixels just outside the rim, breathing once per loop
// 28 × 34 authored (24-px ring + 2 px of glow, room to rise 3 px and for the shadow below) → 56 × 68 on screen; 16
// frames at 8 fps = a 2-s loop (the swirl repeats every 8 frames = 1 s; the float, rune light and glow once per loop). Palette: violet / purple / muted magenta + one pale lilac highlight, no theme colours.
// Usage: node scripts/portal-kit.mjs → art/gen/portal_01_f00.png … portal_01_f15.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

export const PORTAL = { // owner, 2026-09-30: "more purple / magenta" (concept 1 was blue / teal)
  outline: '#1c1026', // dark plum: sits on sandstone, moss or crimson floors alike
  contact: '#140a1a',
  rim: '#5a3f78', rimLit: '#7a5a9e', rimShade: '#3f2b58',
  rune: '#b05fb8', runeLit: '#d78ad6', runePeak: '#f0cdef',
  swirl: ['#2a1245', '#44206a', '#652c8c', '#8c3fa3', '#b862b8', '#e7b3e2'], // deep violet → purple → muted magenta → pale lilac
  glow: '#a64fb0',
};
const S = 28, H = 34, CX = (S - 1) / 2, REST_Y = 16.5, LIFT = 3, R_OUT = 11.6, R_IN = 8.8, FRAMES = 16;
/** The ring's centre at rest, authored px inside the frame (the renderer anchors the portal here). */
export const PORTAL_REST = { x: CX, y: REST_Y };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function frame(f) {
  const png = new PNG({ width: S, height: H });
  const put = (x, y, hex, a = 255) => {
    if (x < 0 || y < 0 || x >= S || y >= H) return;
    const o = (y * S + x) * 4, [r, g, b] = rgb(hex), k = a / 255, ka = png.data[o + 3] / 255;
    const out = k + ka * (1 - k); // "over" onto what is already there (the contact ring under the glow)
    if (out <= 0) return;
    for (const [i, v] of [[0, r], [1, g], [2, b]]) png.data[o + i] = Math.round((v * k + png.data[o + i] * ka * (1 - k)) / out);
    png.data[o + 3] = Math.round(out * 255);
  };
  const phase = (2 * Math.PI * (f % 8)) / 8; // centre: 8 frames per half turn
  const loop = (2 * Math.PI * f) / FRAMES; // ring light + glow: once per 16 frames
  const lit = Math.floor((f / FRAMES) * 8); // which rune carries the travelling light
  const lift = Math.round(LIFT * (0.5 - 0.5 * Math.cos(loop))); // 0 → 3 → 0 px, eased at both ends, once per loop
  // 1 shadow on the floor: fixed in place, it shrinks and fades as the portal rises
  // far enough below the ring that it always shows (a crescent at the lowest point, the whole oval with a gap when high)
  const shY = REST_Y + 12.5, shRx = 10.5 - 0.8 * lift, shRy = 3.3 - 0.3 * lift, shA = 150 - 28 * lift;
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const e = ((x - CX) / shRx) ** 2 + ((y - shY) / shRy) ** 2;
    if (e <= 1) put(x, y, PORTAL.contact, e < 0.45 ? shA : Math.round(shA * 0.55)); // a darker core, a lighter rim
  }
  const C = REST_Y - lift; // the ring's centre this frame
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const dx = x - CX, dy = y - C, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
    // 4 glow, just outside the rim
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
    const v = arm * 0.66 + depth * 0.5 + (BAYER[((y + lift) % 4) * 4 + (x % 4)] - 0.5) * 0.16;
    const tone = Math.max(0, Math.min(PORTAL.swirl.length - 2, Math.floor(v * (PORTAL.swirl.length - 1))));
    put(x, y, r < 1.3 && f % 8 < 4 ? PORTAL.swirl[5] : PORTAL.swirl[tone]); // the pale eye flickers half the time
  }
  return png;
}

fs.mkdirSync('art/gen', { recursive: true });
for (let f = 0; f < FRAMES; f++) fs.writeFileSync(`art/gen/portal_01_f${String(f).padStart(2, '0')}.png`, PNG.sync.write(frame(f)));
console.log(`wrote portal_01_f00…f${FRAMES - 1} (${S}×${H} authored, ${FRAMES} frames, floating ${LIFT} px)`);
