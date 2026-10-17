// room-types-05 (owner 2026-10-17): a chest the team knows is a mimic shows as one — the content chest (scripts/content-chest.mjs,
// same palette and lid) with its lid breathing: it lifts and settles over a 2 s loop, bone teeth interlock in the gap and two
// dull-red eye pixels peek out of the dark when it is open widest. Baked at screen size (authored 16 × 16 at 2×, the lid moved
// in 1-screen-px steps like the portal float — "blocky = too slow"), 32 frames at 16 fps. Never fully shut: the teeth always show.
// Usage: node scripts/content-mimic.mjs → art/gen/content_mimic_f00..f31.png (32 × 32)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const C = { joint: '#2c1f10', deep: '#1e150a', shadow: '#352615', woodDark: '#4a3220', wood: '#5e4128', woodLight: '#7a5a38', bronze: '#6b5a30', bronzeLight: '#8a7a44', bronzeDark: '#4f4326', contact: '#48351e', gold: '#b8923c', goldMid: '#9a7830', goldDark: '#7a5c28', bone: '#a08c68', eye: '#9a4a30' };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const W = 32, H = 32, S = 2, FRAMES = 32;
const LID = 10, BODY = 3; // authored rows
const GAP_MIN = 2, GAP_MAX = 6; // screen px

function frame(gap) {
  const png = new PNG({ width: W, height: H });
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  const bodyTop = H - BODY * S; // 26
  const lidTop = bodyTop - gap - LID * S;
  // authored pixel → screen block, offset by the part's screen origin
  const A = (oy) => ({ put: (x, y, c) => rect(x * S, oy + y * S, S, S, c), rect: (x, y, w, h, c) => rect(x * S, oy + y * S, w * S, h * S, c) });
  // the mouth: dark between lid and box, outlined at the sides
  rect(0, bodyTop - gap - S, W, gap + S, C.joint);
  rect(S, bodyTop - gap - S, W - 2 * S, gap + S, C.deep);
  // lower teeth stand on the box rim, upper teeth hang from the lid (staggered so they interlock)
  for (const x of [1, 5, 10, 14]) { rect(x * S, bodyTop - S, S, S, C.bone); }
  for (const x of [3, 6, 9, 12]) { rect(x * S, bodyTop - gap, S, S, C.bone); }
  // eyes deep in the dark, only when open widest
  if (gap >= GAP_MAX - 1) for (const x of [7 * S, 9 * S - 1]) put(x, bodyTop - gap + S, C.eye);
  // the box front below the mouth: wood face with the band caps, joint, contact
  const b = A(bodyTop);
  b.rect(0, 0, 16, 2, C.joint); b.rect(1, 0, 14, 1, C.wood);
  for (const x of [3, 11]) b.rect(x, 0, 2, 1, C.bronze);
  b.rect(1, 2, 14, 1, C.contact);
  // the lid, as the closed chest draws it (scripts/content-chest.mjs lid()), lock plate on its front edge
  const l = A(lidTop);
  l.rect(0, 0, 16, 10, C.joint);
  l.rect(1, 1, 14, 8, C.wood);
  for (const y of [1, 4, 7]) l.rect(1, y, 14, 1, C.woodLight);
  for (const y of [3, 6]) l.rect(1, y, 14, 1, C.woodDark);
  for (const x of [3, 11]) { l.rect(x, 1, 2, 9, C.bronze); l.rect(x, 1, 2, 1, C.gold); l.rect(x, 9, 2, 1, C.goldDark); l.rect(x + 1, 2, 1, 7, C.bronzeDark); }
  for (const [x, y] of [[1, 1], [14, 1], [1, 8], [14, 8]]) l.put(x, y, C.gold);
  l.rect(1, 9, 14, 1, C.woodDark);
  for (const x of [3, 11]) l.rect(x, 9, 2, 1, C.goldDark);
  l.rect(7, 7, 2, 3, C.goldDark); l.rect(7, 7, 2, 1, C.gold); l.put(7, 8, C.joint); l.put(8, 9, C.goldDark);
  return png;
}

for (let f = 0; f < FRAMES; f++) {
  const t = f / FRAMES;
  const gap = Math.round(GAP_MIN + (GAP_MAX - GAP_MIN) * (0.5 - 0.5 * Math.cos(2 * Math.PI * t)));
  const name = `content_mimic_f${String(f).padStart(2, '0')}`;
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(frame(gap)));
  process.stdout.write(`${gap} `);
}
console.log(`\nwrote art/gen/content_mimic_f00..f${FRAMES - 1}.png ${W} ${H}`);
