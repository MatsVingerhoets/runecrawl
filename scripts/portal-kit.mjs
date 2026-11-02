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
// 28 × 34 authored (24-px ring + 2 px of glow, room to rise 3 px and for the shadow below) → baked at 56 × 68 screen; 32
// frames at 16 fps = a 2-s loop (the swirl repeats every 16 frames = 1 s; the float, rune light and glow once per loop). Palette: violet / purple / muted magenta + one pale lilac highlight, no theme colours.
// Usage: node scripts/portal-kit.mjs → art/gen/portal_01_f00.png … portal_01_f31.png
//        node scripts/portal-kit.mjs ancient-<toa|cox|tob> → art/gen/portal_ancient_<theme>_f00.png … (room-types-16: the Ancient Portal per board theme)
//        node scripts/portal-kit.mjs ancient-<theme>-b → art/gen/portal_ancient_<theme>_b_f00.png … (portal-links-01: the second pair's colour)
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';

export const PORTAL = { // owner, 2026-09-30: "more purple / magenta" (concept 1 was blue / teal)
  outline: '#1c1026', // dark plum: sits on sandstone, moss or crimson floors alike
  contact: '#140a1a',
  rim: '#5a3f78', rimLit: '#7a5a9e', rimShade: '#3f2b58',
  rune: '#b05fb8', runeLit: '#d78ad6', runePeak: '#f0cdef',
  swirl: ['#2a1245', '#44206a', '#652c8c', '#8c3fa3', '#b862b8', '#e7b3e2'], // deep violet → purple → muted magenta → pale lilac
  glow: '#a64fb0',
};
/** room-types-16: the Ancient Portal — the same portal in weathered grey stone, its runes and swirl in the colour of its
 * board (owner 2026-10-16: brownish on the first, this green on the second, a somewhat dark red on the third), so it
 * never reads as the boss teleport's purple. */
const STONE = { outline: '#1a1a17', contact: '#0e100f', rim: '#5e5c55', rimLit: '#7a776e', rimShade: '#43423d' };
export const ANCIENT = {
  toa: { ...STONE, rune: '#a8783f', runeLit: '#d4a35e', runePeak: '#f4e2bc', swirl: ['#2a1a0e', '#432a16', '#5f3d1f', '#80562c', '#a8783f', '#ecd2a0'], glow: '#8a6234' }, // dark umber → amber brown → pale sand
  cox: { ...STONE, rune: '#3f9c84', runeLit: '#74c9ad', runePeak: '#d2f2e6', swirl: ['#0f2b28', '#17423c', '#205f52', '#2f7f6a', '#57ab90', '#c2ead8'], glow: '#3f9c84' }, // deep jade → jade → pale mint
  tob: { ...STONE, rune: '#a03238', runeLit: '#cf5a5a', runePeak: '#f2c9c2', swirl: ['#2a0a0c', '#430f14', '#62161c', '#842028', '#a8363c', '#e8b0a8'], glow: '#8a2a30' }, // near-black red → blood red → pale rose
};
/** portal-links-01 (owner 2026-11-02, "each pair gets a color"): the board's second pair of Ancient Portals swirls in a
 * second colour — teal on the brown board, gold on the green, amber on the red — clear of the board colour and of the
 * boss teleport's purple. */
export const ANCIENT_B = {
  toa: { ...STONE, rune: '#3f8f8c', runeLit: '#6cbcb6', runePeak: '#d4f0ec', swirl: ['#0c2626', '#123b3c', '#1b5656', '#287372', '#3f9894', '#bfe8e2'], glow: '#3a8682' }, // deep teal → teal → pale aqua
  cox: { ...STONE, rune: '#b8913a', runeLit: '#dcb85e', runePeak: '#f6e8b8', swirl: ['#2a200a', '#433310', '#614a18', '#846626', '#ad8a38', '#efdca0'], glow: '#a07c30' }, // dark bronze → gold → pale straw
  tob: { ...STONE, rune: '#c27a2c', runeLit: '#e3a352', runePeak: '#f8dcb0', swirl: ['#2c1606', '#46230a', '#653410', '#88481a', '#b06a28', '#f0c890'], glow: '#a8662a' }, // burnt umber → amber → pale peach
};
const [, THEME, SECOND] = /^ancient-(toa|cox|tob)(-b)?$/.exec(process.argv[2] ?? '') ?? [];
const VARIANT = THEME ? `ancient_${THEME}${SECOND ? '_b' : ''}` : '01';
const PAL = THEME ? (SECOND ? ANCIENT_B : ANCIENT)[THEME] : PORTAL;
const S = 28, H = 34, CX = (S - 1) / 2, REST_Y = 16.5, LIFT = 3, R_OUT = 11.6, R_IN = 8.8, FRAMES = 32;
/** The ring's centre at rest, authored px inside the frame (the renderer anchors the portal here). */
export const PORTAL_REST = { x: CX, y: REST_Y };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** An authored-size layer with "over" compositing. */
function layer() {
  const png = new PNG({ width: S, height: H });
  const put = (x, y, hex, a = 255) => {
    if (x < 0 || y < 0 || x >= S || y >= H) return;
    const o = (y * S + x) * 4, [r, g, b] = rgb(hex), k = a / 255, ka = png.data[o + 3] / 255;
    const out = k + ka * (1 - k);
    if (out <= 0) return;
    for (const [i, v] of [[0, r], [1, g], [2, b]]) png.data[o + i] = Math.round((v * k + png.data[o + i] * ka * (1 - k)) / out);
    png.data[o + 3] = Math.round(out * 255);
  };
  return { png, put };
}

// Smoothness (owner, 2026-09-30: "make the animation a bit smoother"): 32 frames at 16 fps (still a 2-s loop), and the
// float moves in whole SCREEN pixels (0 → 6 → 0) instead of whole authored pixels (steps of 2): each frame is baked at
// screen size — the shadow and the ring are authored at ½ and doubled, then the ring is shifted up by the lift.
function frame(f) {
  const loop = (2 * Math.PI * f) / FRAMES; // float, ring light, glow: once per loop
  const phase = (2 * Math.PI * (f % 16)) / 16; // centre: half a turn per 16 frames (1 s), two-fold symmetric → seamless
  const rise = 0.5 - 0.5 * Math.cos(loop); // 0 → 1 → 0, eased at both ends
  const liftPx = Math.round(2 * LIFT * rise); // screen px
  const lift = liftPx / 2; // authored px (halves allowed: only the shadow uses it, as a size)
  // 1 shadow on the floor: fixed in place, it shrinks and fades as the portal rises
  const sh = layer();
  const shY = REST_Y + 12.5, shRx = 10.5 - 0.8 * lift, shRy = 3.3 - 0.3 * lift, shA = 150 - 28 * lift;
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const e = ((x - CX) / shRx) ** 2 + ((y - shY) / shRy) ** 2;
    if (e <= 1) sh.put(x, y, PAL.contact, Math.round(e < 0.45 ? shA : shA * 0.55)); // a darker core, a lighter rim
  }
  // 2–4 the ring, glow and centre, at rest; lifted when doubled
  const ring = layer(), put = ring.put;
  const runeAt = (loop / (2 * Math.PI)) * 8; // the travelling light, continuous: between two runes it is shared
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const dx = x - CX, dy = y - REST_Y, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
    // 4 glow, just outside the rim
    if (r > R_OUT && r <= R_OUT + 2.4) {
      const breathe = 0.5 + 0.5 * Math.sin(loop);
      const a = (r <= R_OUT + 1.2 ? 0.55 : 0.25) * (0.35 + 0.65 * breathe);
      if (a > 0.08) put(x, y, PAL.glow, Math.round(255 * a));
      continue;
    }
    if (r > R_OUT) continue;
    // 2 rune ring
    if (r > R_OUT - 0.9 || (r > R_IN && r <= R_IN + 0.7)) { put(x, y, PAL.outline); continue; }
    if (r > R_IN) {
      const side = dx + dy; // kit lighting: upper-left lit, lower-right shaded
      put(x, y, side < -3 ? PAL.rimLit : side > 3 ? PAL.rimShade : PAL.rim);
      const k = Math.round(((th + Math.PI) / (2 * Math.PI)) * 8) % 8; // nearest of eight notches
      const off = Math.abs(th + Math.PI - (k * 2 * Math.PI) / 8);
      if (Math.min(off, 2 * Math.PI - off) * r < 0.75 && r > R_IN + 0.8 && r < R_OUT - 1.0) {
        const m = (((k - runeAt) % 8) + 8) % 8; // how far this rune is ahead of the light (7.x = just behind it)
        put(x, y, m < 0.5 || m > 7.5 ? PAL.runePeak : m > 6.5 ? PAL.runeLit : PAL.rune); // peak + a trailing afterglow
      }
      continue;
    }
    // 3 centre: two-armed spiral, darker toward the rim, brightest in the eye
    const arm = 0.5 + 0.5 * Math.sin(2 * th - 1.05 * r + phase);
    const depth = 1 - r / R_IN;
    const v = arm * 0.66 + depth * 0.5 + (BAYER[(y % 4) * 4 + (x % 4)] - 0.5) * 0.16;
    const tone = Math.max(0, Math.min(PAL.swirl.length - 2, Math.floor(v * (PAL.swirl.length - 1))));
    put(x, y, r < 1.3 && f % 16 < 8 ? PAL.swirl[5] : PAL.swirl[tone]); // the pale eye flickers half the time
  }
  // double both (nearest), the ring lifted by liftPx screen px, composited over the shadow
  const out = new PNG({ width: S * 2, height: H * 2 });
  const W2 = S * 2, H2 = H * 2;
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const o = (y * W2 + x) * 4, s = ((y >> 1) * S + (x >> 1)) * 4;
    const ry = y + liftPx, rs = ry < H2 ? ((ry >> 1) * S + (x >> 1)) * 4 : -1;
    const b = [...sh.png.data.slice(s, s + 4)], t = rs < 0 ? [0, 0, 0, 0] : [...ring.png.data.slice(rs, rs + 4)];
    const ka = t[3] / 255, kb = b[3] / 255, a = ka + kb * (1 - ka);
    for (let i = 0; i < 3; i++) out.data[o + i] = a > 0 ? Math.round((t[i] * ka + b[i] * kb * (1 - ka)) / a) : 0;
    out.data[o + 3] = Math.round(a * 255);
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { // run, not imported (boss-portal-mocks reads the palettes)
fs.mkdirSync('art/gen', { recursive: true });
for (let f = 0; f < FRAMES; f++) fs.writeFileSync(`art/gen/portal_${VARIANT}_f${String(f).padStart(2, '0')}.png`, PNG.sync.write(frame(f)));
console.log(`wrote portal_${VARIANT}_f00…f${FRAMES - 1} (${S * 2}×${H * 2} screen, ${FRAMES} frames, floating ${LIFT * 2} screen px)`);
}
