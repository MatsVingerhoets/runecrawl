// The content-kit palette (art/CONTENT-KIT.md §3) as one shared list, so the checker (content-check.mjs) and the
// snapper (sprite-snap.mjs) agree to the pixel. Indices 26–28 are the accent row (cold blue, blood red, moss green).
export const PALETTE_HEX = [
  '#2c1f10', '#1e150a', '#48351e', '#523c20', '#5c4527', '#634b2b', '#6a512f', '#715836',
  '#352615', '#443118', '#543e23', '#5f4828', '#745c3a', '#896a3e',
  '#4a3220', '#5e4128', '#7a5a38', '#4f4326', '#6b5a30', '#8a7a44', '#8c7a5c', '#a08c68', '#7a5c28', '#8e6e2c', '#9a7830', '#b8923c',
  '#5b7d8a', '#a53f2a', '#5c6b3a',
];
const toRGB = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const PALETTE = PALETTE_HEX.map(toRGB);
export const ACCENT = new Set([26, 27, 28]);

// ITEM palette (art/CONTENT-KIT.md §3d, former sprites skill §4Q, owner 2026-10-03: "each item needs its own identity"): inventory
// icons are global collectibles, not props of the first board, so they draw from the kit browns PLUS controlled material
// rows — the item modal's UI rows (ITEM-MODAL.md §3b: iron, parchment, brass, gem red) and the materials items are made
// of. Same outline (#2c1f10), same pixel density, same ≤ 12 colours per icon; only the hue envelope is wider.
export const ITEM_ROWS = {
  steel: ['#3b3f46', '#5a6069', '#7f8791', '#a6adb5', '#cfd4d8'],   // polished steel / silver, cool — padlocks, anchors, blades
  iron: ['#3a3430', '#4b4642', '#6a625a', '#8a8178'],              // dark worn iron, warm grey — bomb shells, rivets
  parchment: ['#a8875a', '#c29d68', '#d6b882', '#e3c590'],         // paper, scrolls, maps
  brass: ['#d0a048'],                                              // one light brass tone above the kit's worn gold
  ivory: ['#c4b48e', '#ddd0ad'],                                   // bone that reads as bone, above the kit's dusty beige
  ink: ['#1c2230'],                                                // ink, deep glass shadow
  red: ['#5a1a16', '#a02622', '#c8402e', '#e88a6a'],               // wax, liquids, ribbons, embers (saturation up to 0.80)
  green: ['#2f5a2e', '#4e8a3a', '#7fb24f'],                        // cords, liquids, return / nature magic
  blue: ['#24405e', '#3a6a95', '#5b9ac8', '#9ccfe8'],              // gems, water, cold magic
  purple: ['#4a2d6a', '#7a4fa8', '#b08ad8'],                       // teleport / arcane magic
  portal: ['#652c8c', '#8c3fa3', '#b862b8', '#e7b3e2'],            // the portal's own magenta (art/PORTAL.md) — anything tied to the portal
  glow: ['#a9dde3'],                                               // pale magic core, glass glint
};
export const ITEM_PALETTE_HEX = [...PALETTE_HEX, ...Object.values(ITEM_ROWS).flat()];
export const ITEM_PALETTE = ITEM_PALETTE_HEX.map(toRGB);

export const nearest = (r, g, b, palette = PALETTE) => {
  let best = Infinity, bi = -1;
  palette.forEach((p, i) => { const d = Math.hypot(p[0] - r, p[1] - g, p[2] - b); if (d < best) { best = d; bi = i; } });
  return { index: bi, dist: best };
};
