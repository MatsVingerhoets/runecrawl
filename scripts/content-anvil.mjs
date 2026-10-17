// room-types-17 (owner 2026-10-17: "can you adjust the anvil slightly yourself? … the big gray boulder that the anvil is
// sitting on just does not fit. maybe remove it and put the anvil directly on the floor"): the one owner-asked edit of an
// RD take. From RD take 2 (art/PROMPTS.md batch 19) the anvil is kept pixel for pixel down to its flared foot (rows 0–23);
// the sandstone block under it is dropped, the foot is closed by a 1-px dark line where it meets the floor, and a soft
// see-through shadow (black, ~35 % alpha, so it darkens whichever floor variant is under it) grounds it. The canvas is
// trimmed so the foot stands on the slot's contact line.
// Owner 2026-10-17 ("give the anvil something to stand on, like a square slab that sits on the floor"): the anvil now stands
// on a low square stone slab in the floor's own browns (the wall stones' lighter browns so it reads as raised at board scale, a light front edge,
// a darker front face, the floor's mortar colour as outline, one crack and a chipped corner); the see-through shadow sits
// under the slab and a darker patch on the slab grounds the foot. Usage: node scripts/content-anvil.mjs → art/gen/content_anvil_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/content_anvil-take2.png'));
const W = 48, H = 38, FOOT = 23; // last anvil row; the block starts under it
const out = new PNG({ width: W, height: H });
const at = (p, x, y) => (y * p.width + x) * (p.data.length / (p.width * p.height));
const isWhite = (i) => src.data[i] > 235 && src.data[i + 1] > 235 && src.data[i + 2] > 235;
// sandstone of the block: warm, light (R − B > 25 and R > 100), never the anvil's cool greys or the orange-hot spot (rows ≤ 9)
const isBlock = (i, y) => y >= 20 && src.data[i] - src.data[i + 2] > 15 && src.data[i] > 90 && !(src.data[i] > 200 && src.data[i + 1] < 160);
const put = (x, y, rgb, a = 255) => { const o = (y * W + x) * 4; out.data[o] = rgb[0]; out.data[o + 1] = rgb[1]; out.data[o + 2] = rgb[2]; out.data[o + 3] = a; };

// 1. the anvil, rows 0..FOOT, untouched (white background and block pixels left out; in the foot row only the anvil's span)
for (let y = 0; y <= FOOT; y++) for (let x = 0; x < W; x++) {
  const i = at(src, x, y);
  if (isWhite(i) || isBlock(i, y)) continue;
  if (y === FOOT && (x < 14 || x > 37)) continue; // the block's own outline beside the foot
  put(x, y, [src.data[i], src.data[i + 1], src.data[i + 2]]);
}
// 2. the slab, drawn first under the anvil: top face rows SY..SY+TH-1, front face below it, 1-px mortar outline
const hex = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const C = { outline: hex('2c1f10'), top: hex('825c3f'), topLo: hex('6d4e35'), edge: hex('966b49'), edgeLo: hex('8c6444'),
  front: hex('523a2a'), frontLo: hex('4b3524'), crack: hex('593f2b'), foot: hex('634630') };
const SX = 5, SW = 38, SY = 17, TH = 12, FH = 6; // x 5..42, top rows 17..28, front rows 29..34; 2-px outline and edges, since the board draws it at half size
const slab = new PNG({ width: W, height: H });
const sput = (x, y, rgb) => { const o = (y * W + x) * 4; slab.data[o] = rgb[0]; slab.data[o + 1] = rgb[1]; slab.data[o + 2] = rgb[2]; slab.data[o + 3] = 255; };
const speck = (x, y) => ((x * 73856093) ^ (y * 19349663)) % 11 === 0; // a loose speckle like the floor stones', never stripes
const X0 = SX, X1 = SX + SW - 1, Y0 = SY, YF = SY + TH, Y1 = SY + TH + FH - 1;
for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
  const border = x <= X0 + 1 || x >= X1 - 1 || y <= Y0 + 1 || y >= Y1 - 1;
  if (border) { sput(x, y, C.outline); continue; }
  if (y < YF) sput(x, y, y <= Y0 + 3 ? C.edgeLo : speck(x, y) ? C.topLo : C.top); // top face, back edge a touch lighter
  else if (y <= YF + 1) sput(x, y, C.edge); // the lit front edge of the top face
  else sput(x, y, speck(x + 5, y) ? C.frontLo : C.front);
}
// rounded corners (the floor stones have none square) and a chipped front-right corner
for (const [x, y] of [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]]) slab.data[(y * W + x) * 4 + 3] = 0;
for (const [x, y] of [[X1 - 2, YF], [X1 - 3, YF], [X1 - 2, YF + 1], [X1 - 3, YF + 1]]) sput(x, y, C.top); // chipped corner
// one hairline crack across the top face's right front, like the floor stones
for (const [x, y] of [[34, 27], [35, 27], [36, 26], [37, 26], [38, 25], [39, 25], [34, 26], [36, 25], [38, 24]]) sput(x, y, C.crack);
// a darker patch where the foot stands (rows 24..26), so the anvil sits on the slab rather than floating in front of it
for (let y = 24; y <= 27; y++) for (let x = 12; x <= 39; x++) {
  if (((x + 0.5 - 25.5) / 14) ** 2 + ((y + 0.5 - 24.5) / 2.6) ** 2 <= 1) sput(x, y, C.foot);
}
// 3. the shadow on the floor under the slab's front, drawn only where the slab is not
const SHADOW = [0, 0, 0], ALPHA = 90;
for (let y = Y1 - 1; y < H; y++) for (let x = 0; x < W; x++) {
  const o = (y * W + x) * 4; if (slab.data[o + 3]) continue;
  if (((x + 0.5 - 24.5) / 20) ** 2 + ((y + 0.5 - (Y1 + 0.5)) / 3.5) ** 2 <= 1) { slab.data.set([...SHADOW, ALPHA], o); }
}
// 4. the anvil over the slab, then its foot closed by a dark line (the take's own outline colour)
const anvil = Buffer.from(out.data); // a copy (Buffer.slice is a view)
out.data.set(slab.data);
for (let o = 0; o < anvil.length; o += 4) if (anvil[o + 3]) out.data.set(anvil.subarray(o, o + 4), o);
const OUTLINE = [5, 4, 4];
for (let x = 0; x < W; x++) if (anvil[(FOOT * W + x) * 4 + 3]) put(x, FOOT + 1, OUTLINE);
fs.writeFileSync('art/gen/content_anvil_01.png', PNG.sync.write(out));
console.log('wrote art/gen/content_anvil_01.png', W, H);
