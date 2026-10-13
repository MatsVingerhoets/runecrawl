// The north door of the owner's RD render (uploads/paste-20261013-215026-f353ccea.png) as TWO sprites, cut on the
// render's drawn-pixel grid (6.355 screen px, measured), nothing redrawn:
//   doorway_north_01 — the structure the door sits in: the two stone pillars and the wooden lintel, with the door's
//                      opening left transparent
//   door_north_01    — the door itself: the barred leaf with its hinges and lock
// Output: art/gen/<name>.png and client/public/art/north-door-parts.png (both parts side by side + assembled, 4×).
import fs from 'node:fs';
import { PNG } from 'pngjs';

const src = PNG.sync.read(fs.readFileSync('/home/developer/.claude-state/uploads/paste-20261013-215026-f353ccea.png'));
const P = 6.355, PHX = -1.86, PHY = 1.57; // grid period + phase (scripts/gate-from-render.mjs measures them)
const kx = (sx) => Math.floor((sx - PHX) / P), ky = (sy) => Math.floor((sy - PHY) / P);
const cx = (k) => Math.round(PHX + (k + 0.5) * P), cy = (k) => Math.round(PHY + (k + 0.5) * P);
const get = (x, y) => { const o = (y * src.width + x) * 4; return [src.data[o], src.data[o + 1], src.data[o + 2]]; };

/** Drawn-pixel cut of a screen rect; `holes` (screen rects) are left transparent. */
function cut(name, sx0, sy0, sx1, sy1, ...holes) {
  const k0 = kx(sx0), k1 = kx(sx1), l0 = ky(sy0), l1 = ky(sy1);
  const hs = holes.map((hole) => ({ k0: kx(hole[0]), l0: ky(hole[1]), k1: kx(hole[2]), l1: ky(hole[3]) }));
  const h = hs[0];
  const out = new PNG({ width: k1 - k0, height: l1 - l0 });
  for (let l = l0; l < l1; l++) for (let k = k0; k < k1; k++) {
    if (hs.some((h) => k >= h.k0 && k < h.k1 && l >= h.l0 && l < h.l1)) continue;
    const [r, g, b] = get(cx(k), cy(l)); const o = ((l - l0) * out.width + (k - k0)) * 4;
    out.data[o] = r; out.data[o + 1] = g; out.data[o + 2] = b; out.data[o + 3] = 255;
  }
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log(name, out.width, out.height, h ? `hole at (${h.k0 - k0}, ${h.l0 - l0}) ${h.k1 - h.k0}×${h.l1 - h.l0}` : '');
  return out;
}
const DOOR = [930, 150, 1195, 400]; // the leaf: between the pillars' inner edges, under the lintel, to the band's bottom line
const ABOVE = [898, 32, 1192, 92]; // the corridor seen above the lintel, between the pillars — not part of the structure
const structure = cut('doorway_north_01', 814, 32, 1310, 400, DOOR, ABOVE); // pillars from their top in the corridor to the band's bottom + the lintel (y 92–150)
const door = cut('door_north_01', ...DOOR);

// the sheet: structure | door | assembled, at 4× on dark
const K = 4, gap = 12;
const assembled = new PNG({ width: structure.width, height: structure.height });
assembled.data.set(structure.data);
const dx = kx(DOOR[0]) - kx(814), dy = ky(DOOR[1]) - ky(32);
for (let y = 0; y < door.height; y++) for (let x = 0; x < door.width; x++) { const s = (y * door.width + x) * 4, d = ((y + dy) * assembled.width + x + dx) * 4; assembled.data.set(door.data.subarray(s, s + 4), d); }
const items = [structure, door, assembled];
const W = items.reduce((a, p) => a + p.width * K + gap, gap), H = Math.max(...items.map((p) => p.height)) * K + 2 * gap;
const sheet = new PNG({ width: W, height: H });
for (let i = 0; i < sheet.data.length; i += 4) { sheet.data[i] = 0x12; sheet.data[i + 1] = 0x10; sheet.data[i + 2] = 0x0e; sheet.data[i + 3] = 255; }
let ox = gap;
for (const p of items) {
  for (let y = 0; y < p.height * K; y++) for (let x = 0; x < p.width * K; x++) { const s = (((y / K) | 0) * p.width + ((x / K) | 0)) * 4; if (!p.data[s + 3]) continue; sheet.data.set(p.data.subarray(s, s + 4), ((y + gap) * W + ox + x) * 4); }
  ox += p.width * K + gap;
}
fs.writeFileSync('client/public/art/north-door-parts.png', PNG.sync.write(sheet));
console.log('sheet', W, H);
