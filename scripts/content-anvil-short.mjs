// room-types-17: the Smith's Anvil with a SHORTER stone plinth, cut by hand from RD take 4 (content_anvil_02, the v5 anvil the
// owner picked: "this is the one i want to lessen the height for" — same width and length, only less height).
// The owner asked for the manual cut to save credits ("can you try to manually shorten the stone it is sitting on?").
// The anvil's iron is untouched and no new colours are used; only the plinth is cut, using the take's own pixels:
//  - beside the anvil: the plinth's top drops from row 7 to row 14 — stone beside the anvil in rows 7–13 goes (the anvil's own outline stays), stone pixels
//    inside the anvil's outline span become outline, and row 14 beside the anvil becomes the plinth's new top outline;
//  - below the feet: rows 23–24 (middle course) and 28–29 (dark lower course) are dropped;
//  - then made LONGER (owner: "this is waay too small … it should be lengthier and a bit wider", a red box ~55 px wide):
//    columns that are (nearly) identical to their right neighbour are repeated, so flat runs grow and no detail is
//    stretched — horn (3, 4, 6, 7), the anvil's plain middle (21) and the slab's right end (31); the hot spot (26–27) and
//    the feet keep their size. 36 → 52 px wide.
// Usage (after scripts/content-props.mjs): node scripts/content-anvil-short.mjs → art/gen/content_anvil_03.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/content_anvil_02.png'));
const { width: W, height: H } = src;
if (W !== 36 || H !== 32) throw new Error(`content_anvil_02 is ${W} × ${H}, expected take 4's 36 × 32`);
const OUTLINE = [0x05, 0x04, 0x04];
const STONE = new Set(['624630', '815c3f', '2b2016', '6c4e35', '513a2a', '2b1f10', '402b1b', '4a3828']);
const IRON = new Set(['abb6be', '7f848b', '3a3b44', 'd36f31', '5a5d65', '25252f']);
const hex = (x, y) => { const i = (y * W + x) * 4; return [0, 1, 2].map((c) => src.data[i + c].toString(16).padStart(2, '0')).join(''); };
const nearIron = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
  const nx = x + dx, ny = y + dy;
  return nx >= 0 && ny >= 0 && nx < W && ny < H && IRON.has(hex(nx, ny));
});
const TOP = 14; // the plinth's new top row beside the anvil
const DROP = new Set([23, 24, 28, 29]);

const rows = [];
for (let y = 0; y < H; y++) {
  if (DROP.has(y)) continue;
  const row = Buffer.from(src.data.subarray(y * W * 4, (y + 1) * W * 4));
  const iron = [...Array(W).keys()].filter((x) => IRON.has(hex(x, y)));
  const [l, r] = iron.length ? [iron[0] - 1, iron[iron.length - 1] + 1] : [W, -1]; // the anvil's outline span in this row
  for (let x = 0; x < W; x++) {
    const i = x * 4, opaque = src.data[(y * W + x) * 4 + 3] >= 128;
    const set = (rgb, a = 255) => { row[i] = rgb[0]; row[i + 1] = rgb[1]; row[i + 2] = rgb[2]; row[i + 3] = a; };
    const beside = x < l || x > r;
    if (y >= 7 && y < TOP && opaque) {
      if (beside && (STONE.has(hex(x, y)) || !nearIron(x, y))) set([0, 0, 0], 0); // keep the anvil's own outline
      else if (STONE.has(hex(x, y))) set(OUTLINE);
    }
    if (y === TOP && beside && opaque) set(OUTLINE);
  }
  rows.push(row);
}
const REPEAT = { 3: 1, 4: 2, 6: 2, 7: 1, 21: 7, 31: 3 }; // source column → extra copies
const cols = [...Array(W).keys()].flatMap((x) => Array(1 + (REPEAT[x] ?? 0)).fill(x));
const out = new PNG({ width: cols.length, height: rows.length });
rows.forEach((r, y) => cols.forEach((sx, x) => r.copy(out.data, (y * cols.length + x) * 4, sx * 4, sx * 4 + 4)));
fs.writeFileSync('art/gen/content_anvil_03.png', PNG.sync.write(out));
console.log(`wrote content_anvil_03 ${cols.length} × ${rows.length} (plinth cut and lengthened from content_anvil_02, take 4)`);
