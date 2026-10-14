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

// --- fit to the room kit (owner: "adjust the wall corners of the rooms and the beams of the doorway so its a better fit")
// The render's opening is 42 px, our corridor floor is 44 and its wall bands 18 → the structure becomes 80 wide so both
// pillars sit exactly on the bands, and 72 tall so the pillars run the corridor's full 48 px to the next room's wall.
// Only the render's own pixels are used: plain lintel columns and a pillar block course are duplicated, nothing drawn.
const dup = (png, axis, at, n, from = at) => { // insert n columns (axis 'x') / rows ('y') at index `at`, copied from index `from` on
  const W = png.width, H = png.height, out = new PNG({ width: axis === 'x' ? W + n : W, height: axis === 'y' ? H + n : H });
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) {
    const sx = axis === 'x' ? (x < at ? x : x < at + n ? from + ((x - at) % 2) : x - n) : x; // for pairs, alternate the two source columns
    const sy = axis === 'y' ? (y < at ? y : y < at + n ? from + (y - at) : y - n) : y;
    out.data.set(png.data.subarray((sy * W + sx) * 4, (sy * W + sx) * 4 + 4), (y * out.width + x) * 4);
  }
  return out;
};
fs.copyFileSync('art/gen/doorway_north_01.png', 'art/gen/candidates/doorway_north_raw.png');
fs.copyFileSync('art/gen/door_north_01.png', 'art/gen/candidates/door_north_raw.png');
let fit = dup(structure, 'x', 34, 2); // lintel: two plain grain columns (34, 35) repeated → opening 18–62 (44), right pillar 62–80
fit = dup(fit, 'y', 7, 14, 24); // pillars: 14 rows of the tall block below the lintel (rows 24–37, the opening transparent there) inserted under the cap's joint → one course taller, the lintel untouched
// the pillars' outer dark outlines (the render's edge against black) would sit on the corridor bands' lit outer edges and
// read as a gap: trim 2 px on each side → 76 wide, the bands' own 2-px edges carry on past the pillars
const fit80 = fit; // the untrimmed 80 × 72: the render's pillars 18 wide at cols 0–17 / 62–79
{ const t = new PNG({ width: fit.width - 4, height: fit.height }); for (let y = 0; y < t.height; y++) t.data.set(fit.data.subarray((y * fit.width + 2) * 4, (y * fit.width + 2 + t.width) * 4), y * t.width * 4); fit = t; }
fs.writeFileSync('art/gen/doorway_north_01.png', PNG.sync.write(fit));
console.log('doorway_north_01 fitted', fit.width, fit.height, 'opening at (16, 33) 44×39');
let dfit = dup(door, 'x', 11, 1); // door: one plain panel column in the second panel …
dfit = dup(dfit, 'x', 28, 1); // … and one in the fourth → 44 wide, bars stay even
fs.writeFileSync('art/gen/door_north_01.png', PNG.sync.write(dfit));
console.log('door_north_01 fitted', dfit.width, dfit.height);
// the sheet again with the fitted parts
{
  const assembled = new PNG({ width: fit.width, height: fit.height }); assembled.data.set(fit.data);
  for (let y = 0; y < dfit.height; y++) for (let x = 0; x < dfit.width; x++) { const s = (y * dfit.width + x) * 4, d = ((y + 33) * assembled.width + x + 18) * 4; assembled.data.set(dfit.data.subarray(s, s + 4), d); }
  const items = [fit, dfit, assembled];
  const W = items.reduce((a, p) => a + p.width * K + gap, gap), H = Math.max(...items.map((p) => p.height)) * K + 2 * gap;
  const sheet = new PNG({ width: W, height: H });
  for (let i = 0; i < sheet.data.length; i += 4) { sheet.data[i] = 0x12; sheet.data[i + 1] = 0x10; sheet.data[i + 2] = 0x0e; sheet.data[i + 3] = 255; }
  let ox = gap;
  for (const p of items) { for (let y = 0; y < p.height * K; y++) for (let x = 0; x < p.width * K; x++) { const s = (((y / K) | 0) * p.width + ((x / K) | 0)) * 4; if (!p.data[s + 3]) continue; sheet.data.set(p.data.subarray(s, s + 4), ((y + gap) * W + ox + x) * 4); } ox += p.width * K + gap; }
  fs.writeFileSync('client/public/art/north-door-parts.png', PNG.sync.write(sheet));
}

// --- doorway_north_02: the doorway slanted forwards (owner: "the height of the door with the doorway should be the
// height of the wall"): the lintel + the opening are foreshortened from 49 rows to the top band's 24 (lintel 10 → 5,
// opening 39 → 19, rows picked from the render's own), the pillars keep running the corridor's 48 px above (the
// pillar course is continued with the render's block rows). Structure only — the door follows if the owner likes it.
{
  const f = PNG.sync.read(fs.readFileSync('art/gen/doorway_north_01.png')); // 76 × 72: pillars rows 0–22, lintel 23–32, opening 33–71
  const W = f.width, row = (y) => f.data.subarray(y * W * 4, (y + 1) * W * 4);
  const pick = (from, to, n) => Array.from({ length: n }, (_, i) => Math.round(from + (i * (to - from)) / (n - 1)));
  const rows = [
    ...Array.from({ length: 23 }, (_, i) => i), // the pillars above the lintel as they are
    ...Array.from({ length: 25 }, (_, i) => 34 + i), // + 25 rows of the pillars' tall block (the opening columns are transparent there) → 48 rows of corridor
    ...[23, 25, 27, 30, 32], // the lintel: lit top edge … dark bottom edge, 5 rows
    ...pick(33, 71, 19), // the opening beside the pillars: 19 rows, the pillar feet kept
  ];
  const out = new PNG({ width: W, height: rows.length });
  rows.forEach((sy, y) => out.data.set(row(sy), y * W * 4));
  fs.writeFileSync('art/gen/doorway_north_02.png', PNG.sync.write(out));
  console.log('doorway_north_02 slanted', out.width, out.height, 'lintel rows 48–52, opening rows 53–71');
  // sheet: the two doorways side by side at 4×
  const items = [fit, out];
  const SW = items.reduce((a, p) => a + p.width * K + gap, gap), SH = Math.max(...items.map((p) => p.height)) * K + 2 * gap;
  const sheet = new PNG({ width: SW, height: SH });
  for (let i = 0; i < sheet.data.length; i += 4) { sheet.data[i] = 0x12; sheet.data[i + 1] = 0x10; sheet.data[i + 2] = 0x0e; sheet.data[i + 3] = 255; }
  let ox = gap;
  for (const p of items) { for (let y = 0; y < p.height * K; y++) for (let x = 0; x < p.width * K; x++) { const s = (((y / K) | 0) * p.width + ((x / K) | 0)) * 4; if (!p.data[s + 3]) continue; sheet.data.set(p.data.subarray(s, s + 4), ((y + gap) * SW + ox + x) * 4); } ox += p.width * K + gap; }
  fs.writeFileSync('client/public/art/north-doorway-slant.png', PNG.sync.write(sheet));
}

// --- owner 2026-10-13: "the parts in red should just be the normal wall" — the pillars must NOT run up the corridor
// (the corridor's own wall bands stay); the structure is only the lintel + the pillar feet beside the opening, i.e. the
// part inside the room's top wall band. _01 keeps the render's full-height doorway (49 rows, lintel 25 px up the
// corridor), _02 the slanted one (24 rows = the band).
for (const [name, from] of [['doorway_north_01', 23], ['doorway_north_02', 48]]) {
  const f = PNG.sync.read(fs.readFileSync(`art/gen/${name}.png`));
  const out = new PNG({ width: f.width, height: f.height - from });
  out.data.set(f.data.subarray(from * f.width * 4));
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log(name, 'trimmed to', out.width, out.height);
}

// --- owner 2026-10-13: "the pillar is not part of the wall, it should be embedded into it … make the pillar the width of
// the wall hallway on top so it lines up. same for the right side. also give the left and right pillar the same colors.
// the color should match the wall colors palette." → each pillar foot becomes 18 px (the corridor band's width) and
// carries the band's own edges: lit outer column `966b49`, 2-px dark inner edge `2c2016` + lit sliver beside the
// opening (as the band has beside the corridor floor), the wall's shaded row + base line `2c2016` at the bottom. The
// fill is the render's LEFT pillar stone mapped to the wall palette; the right pillar is its mirror. The lintel is the
// opening's exact width (44) on top. Structure = 80 × h at (40, 24 − h).
// Owner 2026-10-14: "go back to the actual pillar we used before, you are just extending the wall now" — the pillars
// are the RENDER's pillars: 18 px (the hallway wall's width, lined up with the bands above), the left one mirrored for
// the right so both match, every pixel mapped to the wall palette (owner: "the color should match the wall colors
// palette"), the render's outlines and block joints kept. Lintel = the 44-px opening.
const WALL_PAL = ['2c2016', '3d2c1e', '4b3524', '593f2b', '634630', '6d4e35', '77553a', '825c3f', '8c6444', '966b49'].map((h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
const nearest = (r, g, b) => WALL_PAL.reduce((best, c) => { const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2; return d < best.d ? { d, c } : best; }, { d: Infinity, c: WALL_PAL[0] }).c;
const slantRows = [23, 25, 27, 30, 32, ...Array.from({ length: 19 }, (_, i) => Math.round(33 + (i * 38) / 18))]; // _02 row → fit80 row
for (const [name, lintelRows, rowMap] of [['doorway_north_01', 10, (r) => 23 + r], ['doorway_north_02', 5, (r) => slantRows[r]]]) {
  const f = PNG.sync.read(fs.readFileSync(`art/gen/${name}.png`)); // the trimmed cut: the lintel at cols 16–59
  const H = f.height, out = new PNG({ width: 80, height: H });
  const put = (x, y, rgb) => { const o = (y * 80 + x) * 4; out.data[o] = rgb[0]; out.data[o + 1] = rgb[1]; out.data[o + 2] = rgb[2]; out.data[o + 3] = 255; };
  for (let y = 0; y < H; y++) for (let c = 0; c < 18; c++) {
    const o = (rowMap(y) * 80 + c) * 4, s = fit80.data;
    if (!s[o + 3]) continue;
    const rgb = nearest(s[o], s[o + 1], s[o + 2]);
    put(c, y, rgb); // left: the render's left pillar
    put(79 - c, y, rgb); // right: its mirror
  }
  for (let y = 0; y < lintelRows; y++) for (let x = 0; x < 44; x++) { const o = (y * f.width + 16 + x) * 4; if (f.data[o + 3]) put(18 + x, y, f.data.subarray(o, o + 3)); }
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log(name, "the render's pillars, 18 px, mirrored, wall palette", out.width, out.height);
}
{ // sheet: both variants at 4×
  const items = ['doorway_north_01', 'doorway_north_02'].map((n) => PNG.sync.read(fs.readFileSync(`art/gen/${n}.png`)));
  const SW = items.reduce((a, p) => a + p.width * K + gap, gap), SH = Math.max(...items.map((p) => p.height)) * K + 2 * gap;
  const sheet = new PNG({ width: SW, height: SH });
  for (let i = 0; i < sheet.data.length; i += 4) { sheet.data[i] = 0x12; sheet.data[i + 1] = 0x10; sheet.data[i + 2] = 0x0e; sheet.data[i + 3] = 255; }
  let ox = gap;
  for (const p of items) { for (let y = 0; y < p.height * K; y++) for (let x = 0; x < p.width * K; x++) { const s = (((y / K) | 0) * p.width + ((x / K) | 0)) * 4; if (!p.data[s + 3]) continue; sheet.data.set(p.data.subarray(s, s + 4), ((y + gap) * SW + ox + x) * 4); } ox += p.width * K + gap; }
  fs.writeFileSync('client/public/art/north-doorway-slant.png', PNG.sync.write(sheet));
}
