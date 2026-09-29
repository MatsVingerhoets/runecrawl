// Content kit tickets 3 + 8: the chest family, authored on the kit palette (art/CONTENT-KIT.md).
// Closed (16×12): an aged-wood lid of three planks seen from above, two dark-bronze bands with worn-gold caps,
// gold corner studs, a gold lock plate on the near edge, a thin darker front edge and a contact row.
// Open (16×16): the same box with its lid flipped up behind it (underside showing), the interior dark and empty.
// Usage: node scripts/content-chest.mjs  → art/gen/content_chest_01.png, art/gen/content_chest_open_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const C = { joint: '#2c1f10', deep: '#1e150a', shadow: '#352615', woodDark: '#4a3220', wood: '#5e4128', woodLight: '#7a5a38', bronze: '#6b5a30', bronzeLight: '#8a7a44', bronzeDark: '#4f4326', contact: '#48351e', gold: '#b8923c', goldMid: '#9a7830', goldDark: '#7a5c28' };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const canvas = (W, H) => {
  const png = new PNG({ width: W, height: H });
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  return { png, put, rect, W, H };
};

/** The closed lid seen from above, drawn with its top-left at (x0, y0): 16 wide, 10 tall + front edge + contact row = 12. */
function lid({ put, rect }, x0, y0) {
  rect(x0, y0, 16, 10, C.joint);
  rect(x0 + 1, y0 + 1, 14, 8, C.wood);
  for (const y of [1, 4, 7]) rect(x0 + 1, y0 + y, 14, 1, C.woodLight); // plank highlights
  for (const y of [3, 6]) rect(x0 + 1, y0 + y, 14, 1, C.woodDark); // plank gaps
  for (const x of [3, 11]) { rect(x0 + x, y0 + 1, 2, 9, C.bronze); rect(x0 + x, y0 + 1, 2, 1, C.gold); rect(x0 + x, y0 + 9, 2, 1, C.goldDark); rect(x0 + x + 1, y0 + 2, 1, 7, C.bronzeDark); }
  for (const [x, y] of [[1, 1], [14, 1], [1, 8], [14, 8]]) put(x0 + x, y0 + y, C.gold);
}

// --- closed
{
  const c = canvas(16, 12);
  lid(c, 0, 0);
  c.rect(1, 9, 14, 1, C.woodDark); // front edge
  for (const x of [3, 11]) c.rect(x, 9, 2, 1, C.goldDark); // band caps sit over the front edge
  c.rect(0, 10, 16, 1, C.joint);
  c.rect(1, 11, 14, 1, C.contact);
  c.rect(7, 7, 2, 3, C.goldMid); c.rect(7, 7, 2, 1, C.gold); c.put(7, 8, C.joint); c.put(8, 9, C.goldDark); // lock plate
  fs.writeFileSync('art/gen/content_chest_01.png', PNG.sync.write(c.png));
  console.log('wrote art/gen/content_chest_01.png 16 12');
}

// --- open: lid flipped up behind the box (rows 0–5 show its underside), box rows 6–15 with a dark, empty interior
{
  const c = canvas(16, 16);
  // lid underside: plain dark wood with the bands' backs, outlined
  c.rect(0, 0, 16, 7, C.joint);
  c.rect(1, 1, 14, 5, C.woodLight); // the lid underside faces up now, so it is lit like the top was
  c.rect(1, 4, 14, 2, C.wood);
  c.rect(1, 5, 14, 1, C.woodDark);
  for (const x of [3, 11]) { c.rect(x, 1, 2, 5, C.bronze); c.rect(x, 1, 2, 1, C.bronzeLight); }
  for (const [x, y] of [[1, 1], [14, 1]]) c.put(x, y, C.goldDark);
  // box: rim of wood, dark interior, bands on the front wall, lock plate hanging on the front
  c.rect(0, 6, 16, 9, C.joint);
  c.rect(1, 7, 14, 7, C.wood);
  c.rect(2, 8, 12, 4, C.shadow); // the empty interior
  c.rect(2, 8, 12, 1, C.deep); // deepest under the raised lid
  c.rect(1, 12, 14, 1, C.woodLight); // front rim catches the light
  c.rect(1, 13, 14, 1, C.wood); // front face
  for (const x of [3, 11]) { c.rect(x, 12, 2, 2, C.bronze); c.rect(x, 12, 2, 1, C.gold); }
  c.rect(7, 12, 2, 2, C.goldMid); c.put(7, 13, C.goldDark);
  c.rect(0, 14, 16, 1, C.joint);
  c.rect(1, 15, 14, 1, C.contact);
  fs.writeFileSync('art/gen/content_chest_open_01.png', PNG.sync.write(c.png));
  console.log('wrote art/gen/content_chest_open_01.png 16 16');
}
