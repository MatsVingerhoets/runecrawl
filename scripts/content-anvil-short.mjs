// room-types-17: the Smith's Anvil with a SHORTER stone plinth, cut by hand from RD take 6 (content_anvil_02) on the owner's
// call (2026-10-17: "i dont want to waste more creds on it. can you try to manually shorten the stone it is sitting on?").
// The anvil's iron is untouched; only the plinth is cut, using the take's own pixels:
//  - above the feet: the plinth's top drops from row 14 to row 20 — the stone beside the anvil in rows 14–19 goes, the stone
//    pixels touching the feet become outline, and row 20 beside the feet becomes the plinth's new top outline;
//  - below the feet: rows 26 and 29–32 are dropped (one row of the light top course, most of the dark lower course).
// Usage (after scripts/content-props.mjs): node scripts/content-anvil-short.mjs → art/gen/content_anvil_03.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/content_anvil_02.png'));
const { width: W, height: H } = src;
if (W !== 40 || H !== 35) throw new Error(`content_anvil_02 is ${W} × ${H}, expected take 6's 40 × 35`);
const OUTLINE = [0x05, 0x04, 0x04];
const STONE = new Set(['2b2016', '815c3f', '4a3828', '6c4e35', '402b1b', '513a2a', '624630']);
const hex = (i) => [0, 1, 2].map((c) => src.data[i + c].toString(16).padStart(2, '0')).join('');
const FEET = [10, 33]; // the outline columns of the anvil's left and right foot
const DROP = new Set([26, 29, 30, 31, 32]);

const rows = [];
for (let y = 0; y < H; y++) {
  if (DROP.has(y)) continue;
  const row = Buffer.from(src.data.subarray(y * W * 4, (y + 1) * W * 4));
  for (let x = 0; x < W; x++) {
    const i = x * 4, si = (y * W + x) * 4;
    const set = (rgb, a = 255) => { row[i] = rgb[0]; row[i + 1] = rgb[1]; row[i + 2] = rgb[2]; row[i + 3] = a; };
    const outside = x < FEET[0] || x > FEET[1];
    if (y >= 14 && y <= 19 && src.data[si + 3] >= 128) {
      if (outside) set([0, 0, 0], 0);
      else if (STONE.has(hex(si))) set(OUTLINE);
    }
    if (y === 20 && outside && src.data[si + 3] >= 128) set(OUTLINE);
  }
  rows.push(row);
}
// trim the now-empty rows at the top (none expected: the anvil's top face is row 0)
const out = new PNG({ width: W, height: rows.length });
rows.forEach((r, y) => r.copy(out.data, y * W * 4));
fs.writeFileSync('art/gen/content_anvil_03.png', PNG.sync.write(out));
console.log(`wrote content_anvil_03 ${W} × ${rows.length} (plinth cut from content_anvil_02)`);
