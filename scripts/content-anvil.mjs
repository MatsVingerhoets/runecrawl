// room-types-17 (owner 2026-10-17: "can you adjust the anvil slightly yourself? … the big gray boulder that the anvil is
// sitting on just does not fit. maybe remove it and put the anvil directly on the floor"): the one owner-asked edit of an
// RD take. From RD take 2 (art/PROMPTS.md batch 19) the anvil is kept pixel for pixel down to its flared foot (rows 0–23);
// the sandstone block under it is dropped, the foot is closed by a 1-px dark line where it meets the floor, and a soft
// see-through shadow (black, ~35 % alpha, so it darkens whichever floor variant is under it) grounds it. The canvas is
// trimmed so the foot stands on the slot's contact line.
// Owner 2026-10-17 ("give the anvil something to stand on, like a square slab that sits on the floor"): the anvil now stands
// on the shared low square stone slab (scripts/lib/content-slab.mjs).
// Owner 2026-10-17 ("can you add like a hammer and smiths tools in the room"): a smith's hammer lying on the slab in front of
// the foot, and a separate 20 × 20 sprite for the room's right lane, a quench bucket with tongs in it (content_anvil_tools_01). Usage: node scripts/content-anvil.mjs → art/gen/content_anvil_01.png + content_anvil_tools_01.png
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { makeSlab, overSlab } from './lib/content-slab.mjs';

const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/content_anvil-take2.png'));
const W = 48, H = 38, FOOT = 23; // last anvil row; the block starts under it
const out = new PNG({ width: W, height: H });
const at = (p, x, y) => (y * p.width + x) * (p.data.length / (p.width * p.height));
const isWhite = (i) => src.data[i] > 235 && src.data[i + 1] > 235 && src.data[i + 2] > 235;
// sandstone of the block: warm, light (R − B > 25 and R > 100), never the anvil's cool greys or the orange-hot spot (rows ≤ 9)
const isBlock = (i, y) => y >= 20 && src.data[i] - src.data[i + 2] > 15 && src.data[i] > 90 && !(src.data[i] > 200 && src.data[i + 1] < 160);
const opaque = (x, y) => out.data[(y * W + x) * 4 + 3] === 255;
const put = (x, y, rgb, a = 255) => { const o = (y * W + x) * 4; out.data[o] = rgb[0]; out.data[o + 1] = rgb[1]; out.data[o + 2] = rgb[2]; out.data[o + 3] = a; };

// 1. the anvil, rows 0..FOOT, untouched (white background and block pixels left out; in the foot row only the anvil's span)
for (let y = 0; y <= FOOT; y++) for (let x = 0; x < W; x++) {
  const i = at(src, x, y);
  if (isWhite(i) || isBlock(i, y)) continue;
  if (y === FOOT && (x < 14 || x > 37)) continue; // the block's own outline beside the foot
  put(x, y, [src.data[i], src.data[i + 1], src.data[i + 2]]);
}
// 2. the anvil over the shared slab (scripts/lib/content-slab.mjs), its foot closed by a dark line (the take's own outline colour)
const OUTLINE = [5, 4, 4];
for (let x = 0; x < W; x++) if (opaque(x, FOOT)) put(x, FOOT + 1, OUTLINE);
const done = overSlab(makeSlab(W, H, 17, { y0: 24, y1: 27, cx: 25.5, cy: 24.5, rx: 14, ry: 2.6 }), out);
// 3. the tools: text maps in the anvil's own iron greys (k outline, H iron, L light, D dark), wood in the room's browns
const hex = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const TOOL = { k: hex('050404'), H: hex('6b6f77'), L: hex('abb6be'), D: hex('44464d'), o: hex('2c1f10'), A: hex('966b49'),
  M: hex('825c3f'), d: hex('634630'), W: hex('a57444'), w: hex('6d4e35'), q: hex('25252f'), s: hex('3a3b44'), j: hex('71777f') };
const stamp = (png, map, x0, y0) => map.forEach((row, y) => [...row].forEach((c, x) => {
  if (c !== '.') png.data.set([...TOOL[c], 255], ((y0 + y) * png.width + x0 + x) * 4);
}));
const HAMMER = [ // lying on the slab, head left, handle right
  '.kkk............',
  'kLLLk...........',
  'kHLHkkkkkkkkkk..',
  'kHHHkWWWWWWWWWk.',
  'kDHHkwwwwwwwwwk.',
  'kDDDkkkkkkkkkk..',
  '.kkk............',
];
const BUCKET = [ // a wooden quench bucket, two iron hoops, dark water, tongs leaning in it
  '...........k...k....',
  '..........kLk.kHk...',
  '..........kHkkHk....',
  '...........kHHk.....',
  '...........kLk......',
  '...........kHk......',
  '...........kHk......',
  '..........kLk.......',
  '....oooookHkooooo...',
  '...oAAAAkHkAAAAAAo..',
  '..oAqqqkHkqqqqqqqAo.',
  '..oAqqqkkqqqssqqqAo.',
  '..oMAAAAAAAAAAAAAMo.',
  '..ojjjjjjjjjjjjjjjo.',
  '...oMdMMdMMdMMdMMo..',
  '...oMdMMdMMdMMdMMo..',
  '...ojjjjjjjjjjjjjo..',
  '....odMMdMMdMMdMo...',
  '.....ooooooooooo....',
  '....................',
];
if (BUCKET.some((r) => r.length !== 20) || HAMMER.some((r) => r.length !== 16)) throw new Error('tool map width');
stamp(done, HAMMER, 7, 23);
fs.writeFileSync('art/gen/content_anvil_01.png', PNG.sync.write(done));
console.log('wrote art/gen/content_anvil_01.png', W, H);
const tools = new PNG({ width: 20, height: 20 });
tools.data.fill(0);
for (let y = 15; y < 20; y++) for (let x = 0; x < 20; x++) { // the see-through floor shadow, like the slab's
  if (((x + 0.5 - 10.5) / 9) ** 2 + ((y + 0.5 - 18.5) / 1.6) ** 2 <= 1) tools.data.set([0, 0, 0, 90], (y * 20 + x) * 4);
}
stamp(tools, BUCKET, 0, 0);
fs.writeFileSync('art/gen/content_anvil_tools_01.png', PNG.sync.write(tools));
console.log('wrote art/gen/content_anvil_tools_01.png', 20, 20);
