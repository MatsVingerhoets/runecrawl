// doorway_corner_01 — the wall's doorway corner piece (owner 2026-10-13: "a corner piece sprite for the walls … something
// that tells the user there is a doorway here. which we can later put the door in"). 18 × 24 = the corridor band's
// width × the room's top wall band, so it sits on the hallway wall's columns at the opening and keeps the band's edges
// (lit outer column, 2-px dark inner edge + lit sliver towards the opening, the top wall's own base-line rows). Inside:
// two DRESSED QUOIN STONES stacked (untouched crops of the board's wall stone + the kit's dressed-edge tones: lit top row
// and inner-lit column, shaded bottom row and column, 1-px mortar joint between) — small cut blocks against the band's
// big rough courses mark the doorway. Mirrored for the right side. Built from the board's own tones, no RD.
// Then doorway_north_02 = corner | lintel (the render's beam, 44 wide, 5 rows) | corner mirrored = 80 × 24.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const read = (f) => PNG.sync.read(fs.readFileSync(f));
const stone = read('art/gen/candidates/hd_wall_stone_a.png');
const wallTop = read('art/gen/wall_top_01.png'); // 128 × 24 at room x 16
const hex = (s) => [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
const get = (png, x, y) => { const o = (y * png.width + x) * 4; return [png.data[o], png.data[o + 1], png.data[o + 2]]; };
const MORTAR = '2c2016', LIT = '966b49', LIT2 = '8c6444', SHADE = '634630', SHADE_B = '593f2b';
const isMortar = (x, y) => get(stone, x, y).join(',') === hex(MORTAR).join(',');
function cleanSpan(y0, y1) { // widest mortar-free column run in rows y0..y1
  let best = { x: 0, w: 0 }, start = 0;
  for (let x = 0; x <= stone.width; x++) { let clean = x < stone.width; for (let y = y0; clean && y < y1; y++) if (isMortar(x, y)) clean = false; if (!clean) { if (x - start > best.w) best = { x: start, w: x - start }; start = x + 1; } }
  return best;
}
const W = 18, H = 24;
const out = new PNG({ width: W, height: H });
const put = (x, y, c) => { const o = (y * W + x) * 4; const [r, g, b] = typeof c === 'string' ? hex(c) : c; out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255; };
const blocks = [[0, 11, 17], [12, 21, 97]]; // [top row, bottom row, stone course row] — joint at row 11, base rows 22–23 from the wall
for (const [y0, y1, course] of blocks) {
  const span = cleanSpan(course, course + 14), fx = span.x + Math.max(0, (span.w - 13) >> 1);
  for (let y = y0; y <= y1; y++) for (let x = 1; x < 15; x++) {
    if (y === y0) put(x, y, LIT); // the dressed top face
    else if (y === y1) put(x, y, SHADE_B);
    else if (x === 1) put(x, y, LIT2); // the chamfered outer arris
    else if (x === 14) put(x, y, SHADE); // the shaded inner arris, against the opening
    else put(x, y, get(stone, fx + x - 2, course + 2 + (y - y0 - 1) % 11));
  }
}
for (let x = 1; x < 15; x++) put(x, 11, MORTAR); // the joint between the two stones (row 11 = block 1's shade row → mortar)
for (let y = 0; y < H; y++) { put(0, y, LIT); put(15, y, MORTAR); put(16, y, MORTAR); put(17, y, LIT); } // the band's own edges
for (let y = 22; y < H; y++) for (let x = 0; x < W; x++) put(x, y, get(wallTop, 40 - 16 + x, y)); // the top wall's own base-line rows at the left opening's x
fs.writeFileSync('art/gen/doorway_corner_01.png', PNG.sync.write(out));
console.log('doorway_corner_01', W, H);

// the north doorway from the corner piece: corner | lintel | corner mirrored
const lintelSrc = read('art/gen/doorway_north_02.png'); // 80 × 24, the lintel at cols 18–61 rows 0–4
const dw = new PNG({ width: 80, height: 24 });
const cp = (x, y, rgba) => dw.data.set(rgba, (y * 80 + x) * 4);
for (let y = 0; y < 24; y++) for (let x = 0; x < W; x++) { const s = out.data.subarray((y * W + x) * 4, (y * W + x) * 4 + 4); cp(x, y, s); cp(79 - x, y, s); }
for (let y = 0; y < 5; y++) for (let x = 18; x < 62; x++) { const o = (y * 80 + x) * 4; if (lintelSrc.data[o + 3]) cp(x, y, lintelSrc.data.subarray(o, o + 4)); }
fs.writeFileSync('art/gen/doorway_north_02.png', PNG.sync.write(dw));
console.log('doorway_north_02 = corner | lintel | corner', dw.width, dw.height);

// sheet: the corner piece alone and the composed doorway, 6×
const K = 6, gap = 12, items = [out, dw];
const SW = items.reduce((a, p) => a + p.width * K + gap, gap), SH = Math.max(...items.map((p) => p.height)) * K + 2 * gap;
const sheet = new PNG({ width: SW, height: SH });
for (let i = 0; i < sheet.data.length; i += 4) { sheet.data[i] = 0x12; sheet.data[i + 1] = 0x10; sheet.data[i + 2] = 0x0e; sheet.data[i + 3] = 255; }
let ox = gap;
for (const p of items) { for (let y = 0; y < p.height * K; y++) for (let x = 0; x < p.width * K; x++) { const s = (((y / K) | 0) * p.width + ((x / K) | 0)) * 4; if (!p.data[s + 3]) continue; sheet.data.set(p.data.subarray(s, s + 4), ((y + gap) * SW + ox + x) * 4); } ox += p.width * K + gap; }
fs.writeFileSync('client/public/art/doorway-corner.png', PNG.sync.write(sheet));
