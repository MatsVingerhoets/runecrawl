// The content-kit palette (art/CONTENT-KIT.md §3) as one shared list, so the checker (content-check.mjs) and the
// snapper (sprite-snap.mjs) agree to the pixel. Indices 26–28 are the accent row (cold blue, blood red, moss green).
export const PALETTE_HEX = [
  '#2c1f10', '#1e150a', '#48351e', '#523c20', '#5c4527', '#634b2b', '#6a512f', '#715836',
  '#352615', '#443118', '#543e23', '#5f4828', '#745c3a', '#896a3e',
  '#4a3220', '#5e4128', '#7a5a38', '#4f4326', '#6b5a30', '#8a7a44', '#8c7a5c', '#a08c68', '#7a5c28', '#8e6e2c', '#9a7830', '#b8923c',
  '#5b7d8a', '#a53f2a', '#5c6b3a',
];
export const PALETTE = PALETTE_HEX.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
export const ACCENT = new Set([26, 27, 28]);
export const nearest = (r, g, b, palette = PALETTE) => {
  let best = Infinity, bi = -1;
  palette.forEach((p, i) => { const d = Math.hypot(p[0] - r, p[1] - g, p[2] - b); if (d < best) { best = d; bi = i; } });
  return { index: bi, dist: best };
};
