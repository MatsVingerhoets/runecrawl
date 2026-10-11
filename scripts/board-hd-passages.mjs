// Board HD (art/BOARD-HD.md, board-hd-01, owner 2026-10-11): the door pieces and corridors at 1×.
// v2 (owner: "the passages and the rooms floors need to line up better"): every passage is ONE continuous strip of an
// approved HD floor (an untouched crop), sliced into door piece → corridor → door piece, so nothing breaks inside a
// passage: horizontal 80×44 = door_right 16 + corridor 48 + door_left 16; vertical 88×44 = door_bottom 16 + corridor 48
// + door_top 24. The strips sit where the floors' mortar best meets the strip ends and the brightness is the mean of the
// four floor variants. No straight joint spans a 44-px passage (staggered courses), so the room-facing edge gets a
// 2-px sill line in the legacy jamb colour: the doorway is framed on three sides (jambs + sill) like a threshold.
// Until the HD walls land (board-hd-03/04) the jamb lines and the corridor's wall bands are the legacy half-size pieces
// (art/gen/candidates/legacy_*.png) blown up 2× nearest.
// Usage: node scripts/board-hd-passages.mjs [--no-sill]  → art/gen/door_{top,bottom,left,right}_01.png, corridor_{horizontal,vertical}_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const SILL = !process.argv.includes('--no-sill');
const read = (f) => PNG.sync.read(fs.readFileSync(f));
// strip origins found by scoring every 80×44 / 44×88 window of the four floors (mortar at the ends, mean lum ≈ 69)
const H_STRIP = { file: 'art/gen/candidates/hd_floor_big_b.png', x: 70, y: 20 }; // along x (v3: the same take as the room floors)
const V_STRIP = { file: 'art/gen/candidates/hd_floor_big_b.png', x: 188, y: 20 }; // along y
const ACROSS = 44, JAMB = 2;

function strip({ file, x, y }, dir) {
  const f = read(file);
  return (u, w) => { const o = (dir === 'h' ? (y + w) * f.width + x + u : (y + u) * f.width + x + w) * 4; return f.data.subarray(o, o + 3); };
}
const h = strip(H_STRIP, 'h'), v = strip(V_STRIP, 'v');

/** The legacy piece ×2; `floor(x, y)` returns strip pixels for floor positions or null to keep the legacy pixel. */
function piece(name, floor) {
  const old = read(`art/gen/candidates/legacy_${name}.png`);
  const W = old.width * 2, H = old.height * 2;
  const out = new PNG({ width: W, height: H });
  const jamb = old.data.subarray(0, 4); // every legacy door piece starts with a jamb pixel
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const so = ((y >> 1) * old.width + (x >> 1)) * 4, o = (y * W + x) * 4;
    const px = floor(x, y, W, H);
    if (px === 'sill') { jamb.copy(out.data, o); }
    else if (px) { out.data.set(px, o); out.data[o + 3] = 255; }
    else old.data.copy(out.data, o, so, so + 4);
  }
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log(name, W, H);
}
const inside = (w) => w >= 0 && w < ACROSS;
const sill = (d) => SILL && d < JAMB; // d = distance from the room-facing edge

// horizontal passage: door_right (room A's east wall) | corridor | door_left (room B's west wall)
piece('door_right_01', (x, y) => (inside(y - JAMB) ? (sill(x) ? 'sill' : h(x, y - JAMB)) : null));
piece('corridor_horizontal_01', (x, y) => (y >= 18 && y < 62 ? h(16 + x, y - 18) : null));
piece('door_left_01', (x, y, W) => (inside(y - JAMB) ? (sill(W - 1 - x) ? 'sill' : h(64 + x, y - JAMB)) : null));
// vertical passage: door_bottom (room A's south wall) | corridor | door_top (room B's north wall)
piece('door_bottom_01', (x, y) => (inside(x - JAMB) ? (sill(y) ? 'sill' : v(y, x - JAMB)) : null));
piece('corridor_vertical_01', (x, y) => (x >= 18 && x < 62 ? v(16 + y, x - 18) : null));
piece('door_top_01', (x, y, _W, H) => (inside(x - JAMB) ? (sill(H - 1 - y) ? 'sill' : v(64 + y, x - JAMB)) : null));
