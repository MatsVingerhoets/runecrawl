// Content kit ticket 3: the chest, authored on the kit palette (art/CONTENT-KIT.md).
// Seen straight from above: an aged-wood lid of three planks, two dark-bronze bands, a small lock
// plate on the near edge, a thin darker front edge and a contact row. 16×12 authored → 32×24 on screen.
// Usage: node scripts/content-chest.mjs  → art/gen/content_chest_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const W = 16, H = 12;
const C = { joint: '#2c1f10', woodDark: '#4a3220', wood: '#5e4128', woodLight: '#7a5a38', bronze: '#6b5a30', bronzeLight: '#8a7a44', bronzeDark: '#4f4326', contact: '#48351e', gold: '#b8923c', goldMid: '#9a7830', goldDark: '#7a5c28' };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const png = new PNG({ width: W, height: H });
const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };

// lid: rows 1..8, outline on the kit joint colour, three planks with a light top edge each
rect(0, 0, W, 10, C.joint);
rect(1, 1, W - 2, 8, C.wood);
for (const y of [1, 4, 7]) rect(1, y, W - 2, 1, C.woodLight); // plank highlights
for (const y of [3, 6]) rect(1, y, W - 2, 1, C.woodDark); // plank gaps
// front edge (the lid's thin visible face) and the contact row under it
rect(1, 9, W - 2, 1, C.woodDark);
rect(0, 10, W, 1, C.joint);
rect(1, 11, W - 2, 1, C.contact);
// two bronze bands across the lid, over the planks
for (const x of [3, 11]) { rect(x, 1, 2, 9, C.bronze); rect(x, 1, 2, 1, C.bronzeLight); rect(x, 9, 2, 1, C.bronzeDark); rect(x + 1, 2, 1, 7, C.bronzeDark); }
// gold details (owner, 2026-09-28): worn gold caps on the bands, gold corner studs, a gold lock plate — ≤ 10 % of pixels above lum 120
for (const x of [3, 11]) { rect(x, 1, 2, 1, C.gold); rect(x, 9, 2, 1, C.goldDark); }
for (const [x, y] of [[1, 1], [14, 1], [1, 8], [14, 8]]) put(x, y, C.gold);
// lock plate on the near edge, centre: gold with a dark keyhole
rect(7, 7, 2, 3, C.goldMid); rect(7, 7, 2, 1, C.gold); put(7, 8, C.joint); put(8, 9, C.goldDark);
fs.writeFileSync('art/gen/content_chest_01.png', PNG.sync.write(png));
console.log('wrote art/gen/content_chest_01.png', W, H);
