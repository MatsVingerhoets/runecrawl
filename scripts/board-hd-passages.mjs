// Board HD (art/BOARD-HD.md, board-hd-01, owner 2026-10-11: "can you also do the passage floors?"): the door pieces and
// corridors at 1×, their floor cut from the approved HD floor (take F = floor_base_01, an untouched crop). Until the
// HD walls land (board-hd-03/04) the dark jamb lines of the doors and the corridor's wall bands are the legacy half-size
// pieces (art/gen/candidates/legacy_*.png) blown up 2× nearest; every floor pixel is replaced by the crop.
// Usage: node scripts/board-hd-passages.mjs  → art/gen/door_{top,bottom,left,right}_01.png, corridor_{horizontal,vertical}_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const read = (f) => PNG.sync.read(fs.readFileSync(f));
const floor = read('art/gen/candidates/hd_floor_f.png');
const lum = (d, o) => 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2];

/**
 * One piece: the legacy piece ×2, then the floor crop at (fx, fy) wherever `isFloor(x, y, legacyPixelOffset)` says so.
 */
function piece(name, fx, fy, isFloor) {
  const old = read(`art/gen/candidates/legacy_${name}.png`);
  const W = old.width * 2, H = old.height * 2;
  const out = new PNG({ width: W, height: H });
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const so = ((y >> 1) * old.width + (x >> 1)) * 4, o = (y * W + x) * 4;
    if (isFloor(x, y, old.data, so)) { const fo = ((fy + y) * floor.width + fx + x) * 4; floor.data.copy(out.data, o, fo, fo + 3); out.data[o + 3] = 255; }
    else old.data.copy(out.data, o, so, so + 4);
  }
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log(name, W, H);
}

// door pieces: keep only the legacy jamb / joint lines (the near-black mortar), everything else is floor
const notJoint = (_x, _y, d, so) => lum(d, so) > 45;
piece('door_top_01', 40, 0, notJoint);
piece('door_bottom_01', 40, 112, notJoint);
piece('door_left_01', 0, 40, notJoint);
piece('door_right_01', 112, 40, notJoint);
// corridors: 18-px wall bands on both sides stay, the 44-px floor between them is the crop
piece('corridor_horizontal_01', 40, 42, (_x, y) => y >= 18 && y < 62);
piece('corridor_vertical_01', 42, 40, (x) => x >= 18 && x < 62);
