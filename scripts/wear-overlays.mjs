#!/usr/bin/env node
/**
 * The room kit's wear-overlay set (room-kit ticket 9; owner 2026-09-28: "many small subtle variants",
 * then "three wear levels + more variation types + a few bigger pieces"). Run after changing anything
 * here or after dropping a new generated cut-out in:
 *
 *   node scripts/wear-overlays.mjs
 *     → art/gen/overlay_*.png              the authored overlays (seeded, deterministic, on-palette)
 *     → client/src/game/wearOverlays.json  every overlay (authored + generated): zone, placement family,
 *                                          size class, authored size — roomKit.ts reads it
 *     → art/manifest.json                  the overlay entries (replaced as a block)
 *
 * Zones (each room gets 0–1 piece per zone, how many zones depends on its wear level):
 *   topWall (carved border + ledge) · sideWall (the side columns) · bottomEdge (the bottom band) ·
 *   floor (the floor's edge band) · corner (floor corners and along the wall foot)
 * Size classes: 'small' (any decorated room) · 'big' (weathered rooms only, at most one per room).
 * Kinds: 'mark' (solid dark/lit pixels: cracks, chips, rubble…) · 'tint' (translucent: stains, tinted
 * blocks, streaks, sand, dust) — a decorated room's first piece is always a mark so its wear reads at 1×.
 *
 * Line-type wear is drawn here rather than generated: a crack is a 1px dark line in the kit's joint
 * colour, and Retro Diffusion's cut-out style turns "a crack" into a rock. Object-type wear (rubble,
 * broken fragments) is generated (art/PROMPTS.md batch 7) and only registered here.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const DARK = [0x2c, 0x1f, 0x10];
const DEEP = [0x36, 0x26, 0x15];
const LIT = [0x75, 0x5c, 0x3a];
const SAND = [0x8a, 0x6a, 0x3e];

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const blank = (w, h) => new PNG({ width: w, height: h });
const put = (img, x, y, c, a = 255) => {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const d = (y * img.width + x) * 4;
  img.data[d] = c[0]; img.data[d + 1] = c[1]; img.data[d + 2] = c[2]; img.data[d + 3] = a;
};
const paste = (dst, src, ox, oy) => {
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
    const s = (y * src.width + x) * 4;
    if (src.data[s + 3]) put(dst, ox + x, oy + y, [src.data[s], src.data[s + 1], src.data[s + 2]], src.data[s + 3]);
  }
};

// --- generators ------------------------------------------------------------------------------

/** A crack: a random walk biased along (dx,dy), dark core, a lit edge pixel now and then, optional side branch. */
function crack(w, h, seed, vertical, branch) {
  const r = rng(seed);
  const img = blank(w, h);
  const walk = (x, y, dx, dy, n, canBranch) => {
    for (let i = 0; i < n; i++) {
      put(img, x, y, i % 3 === 0 ? DEEP : DARK);
      if (r() < 0.3) put(img, x - dy, y + dx, LIT);
      const wob = r();
      if (dx) { x += dx; y += wob < 0.28 ? -1 : wob < 0.56 ? 1 : 0; }
      else { y += dy; x += wob < 0.28 ? -1 : wob < 0.56 ? 1 : 0; }
      if (canBranch && branch && i === Math.floor(n / 2)) walk(x, y, dx ? 0 : (r() < 0.5 ? 1 : -1), dx ? (r() < 0.5 ? 1 : -1) : 0, Math.max(2, Math.floor(n / 3)), false);
    }
  };
  if (vertical) walk(Math.floor(w / 2), 0, 0, 1, h, true);
  else walk(0, Math.floor(h / 2), 1, 0, w, true);
  return img;
}

/** A chipped edge: a small dark bite out of a block edge with a lit rim along the break. */
function chipEdge(seed) {
  const r = rng(seed);
  const wide = 4 + Math.floor(r() * 3), deep = 3 + Math.floor(r() * 2);
  const img = blank(wide + 1, deep + 1);
  for (let y = 0; y < deep; y++) for (let x = 0; x < wide - y; x++) put(img, x, y, (x + y) % 2 ? DEEP : DARK);
  for (let x = 0; x < wide; x++) put(img, x, Math.max(0, deep - 1 - Math.floor(x / 2)), r() < 0.7 ? LIT : DARK);
  return img;
}

/** A damaged block corner: a dark wedge where the corner broke off, lit along the new edge. */
function blockCorner(seed) {
  const r = rng(seed);
  const n = 4 + Math.floor(r() * 3);
  const img = blank(n + 1, n + 1);
  for (let y = 0; y < n; y++) for (let x = 0; x < n - y; x++) put(img, x, y, (x + y) % 2 ? DEEP : DARK);
  for (let i = 0; i <= n; i++) put(img, i, n - i, LIT);
  return img;
}

/** A soft translucent stain with a ragged edge: lighter (faded / polished) or darker (soot / damp). */
function stain(w, h, seed, darker, strength = 1) {
  const r = rng(seed);
  const img = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - w / 2 + 0.5) / (w / 2), (y - h / 2 + 0.5) / (h / 2));
    if (d < 0.97 && r() > d * 0.6) put(img, x, y, darker ? DEEP : LIT, Math.floor((darker ? 90 + r() * 50 : 100 + r() * 60) * strength)); // legible at 1× under fog (owner: "none of the rooms have wear" at the first alphas)
  }
  return img;
}

/** A missing carved glyph: a dark recess where a piece of the border fell out, lit along its lower rim. */
function glyphGap(seed) {
  const r = rng(seed);
  const w = 3 + Math.floor(r() * 3), h = 3 + Math.floor(r() * 2);
  const img = blank(w, h + 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (r() > 0.15) put(img, x, y, (x + y) % 2 ? DEEP : DARK);
  for (let x = 0; x < w; x++) if (r() > 0.3) put(img, x, h, LIT);
  return img;
}

/** A darker or lighter block: a whole block face tinted (a replaced / weathered stone) — translucent. */
function tintedBlock(w, h, seed, darker) {
  const r = rng(seed);
  const img = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (r() > 0.08) put(img, x, y, darker ? DEEP : LIT, darker ? 110 : 95);
  return img;
}

/** A vertical damp streak down a side column. */
function streak(w, h, seed) {
  const r = rng(seed);
  const img = blank(w, h);
  let x = Math.floor(w / 2);
  for (let y = 0; y < h; y++) {
    const a = Math.floor(80 + 80 * Math.sin((y / h) * Math.PI));
    put(img, x, y, DEEP, a);
    if (r() < 0.5) put(img, x + (r() < 0.5 ? -1 : 1), y, DEEP, Math.floor(a * 0.6));
    if (r() < 0.2) x = Math.max(0, Math.min(w - 1, x + (r() < 0.5 ? -1 : 1)));
  }
  return img;
}

/** A missing chunk at a block's inner edge: a dark notch with a lit rim. */
function notch(seed) {
  const r = rng(seed);
  const w = 4 + Math.floor(r() * 2), h = 5 + Math.floor(r() * 3);
  const img = blank(w + 1, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w - (y === 0 || y === h - 1 ? 1 : 0); x++) put(img, x, y, (x + y) % 2 ? DEEP : DARK);
  for (let y = 0; y < h; y++) if (r() > 0.3) put(img, w - (y === 0 || y === h - 1 ? 1 : 0), y, LIT);
  return img;
}

/** Scuffs: two or three short parallel light scratches on the floor. */
function scuff(w, h, seed) {
  const r = rng(seed);
  const img = blank(w, h);
  const n = 2 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) {
    const y = Math.floor((i + 0.5) * (h / n)), x0 = Math.floor(r() * 3), len = w - x0 - Math.floor(r() * 3);
    for (let x = x0; x < x0 + len; x++) if (r() > 0.25) put(img, x, y, LIT, 160 + Math.floor(r() * 80));
  }
  return img;
}

/** Sand: light grains, densest toward one side (`toward`: 'top' | 'left' | 'corner' | 'none'). */
function sand(w, h, seed, toward) {
  const r = rng(seed);
  const img = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = toward === 'top' ? y / h : toward === 'left' ? x / w : toward === 'corner' ? Math.max(x / w, y / h) : 0.55;
    if (r() < 0.75 * (1 - t) ** 2) put(img, x, y, r() < 0.8 ? SAND : LIT, 110 + Math.floor(r() * 110));
  }
  return img;
}

/** Corner dust: a translucent triangle of settled dust in a floor corner; one piece per corner (flipped), each with its own seed. */
function cornerDust(n, seed, flipX, flipY) {
  const r = rng(seed);
  const img = blank(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const px = flipX ? n - 1 - x : x, py = flipY ? n - 1 - y : y;
    if (px + py < n && r() > (px + py) / n) put(img, x, y, SAND, 90 + Math.floor(r() * 70));
  }
  return img;
}

/** A collapse: a spread of two generated rubble cut-outs plus grit, for weathered rooms only. */
function collapse(seed, a, b) {
  const r = rng(seed);
  // the two cut-outs overlap diagonally so the spread stays inside the floor's edge band (≤ 12 authored px across)
  const img = blank(Math.min(12, Math.max(a.width, b.width) + 3), Math.min(12, Math.max(a.height, b.height) + 3));
  paste(img, a, 0, 0);
  paste(img, b, 3, 3);
  for (let i = 0; i < 12; i++) put(img, Math.floor(r() * img.width), Math.floor(r() * img.height), r() < 0.5 ? SAND : DEEP, 120 + Math.floor(r() * 100));
  return img;
}

// --- the set ---------------------------------------------------------------------------------
// entry: name, zone, place (slot family in roomKit.ts), size ('small' | 'big'), image
const set = [];
const add = (name, zone, place, size, img, kind = 'mark') => set.push({ name, zone, place, size, img, kind });
const gen = (name) => (existsSync(`art/gen/${name}.png`) ? PNG.sync.read(readFileSync(`art/gen/${name}.png`)) : undefined);

// topWall: 4 faded carvings, 4 missing glyphs, 3 border/ledge cracks, 2 tinted ledge blocks, 3 ledge chips
[[10, 7, 131], [14, 7, 132], [8, 7, 133], [12, 6, 134]].forEach(([w, h, s], i) => add(`overlay_hiero_fade_0${i + 1}`, 'topWall', 'border', 'small', stain(w, h, s, false), 'tint'));
[135, 136, 137, 138].forEach((s, i) => add(`overlay_hiero_gap_0${i + 1}`, 'topWall', 'border', 'small', glyphGap(s)));
[[14, 4, 105], [16, 4, 106], [12, 4, 107]].forEach(([w, h, s], i) => add(`overlay_ledge_crack_0${i + 1}`, 'topWall', 'ledge', 'small', crack(w, h, s, false, i === 1)));
[[9, 3, 171, true], [11, 3, 172, false]].forEach(([w, h, s, d], i) => add(`overlay_ledge_block_0${i + 1}`, 'topWall', 'ledge', 'small', tintedBlock(w, h, s, d), 'tint'));
[111, 112, 113].forEach((s, i) => add(`overlay_ledge_chip_0${i + 1}`, 'topWall', 'ledge', 'small', chipEdge(s)));

// sideWall: 4 vertical cracks, 4 damaged block corners, 2 chips, 2 streaks, 2 discolourations, 2 notches
[[6, 13, 101], [6, 15, 102], [7, 11, 103], [6, 16, 104]].forEach(([w, h, s], i) => add(`overlay_wall_crack_0${i + 1}`, 'sideWall', 'side', 'small', crack(w, h, s, true, i % 2 === 0)));
[121, 122, 123, 124].forEach((s, i) => add(`overlay_wall_corner_0${i + 1}`, 'sideWall', 'side', 'small', blockCorner(s)));
[114, 115].forEach((s, i) => add(`overlay_wall_chip_0${i + 1}`, 'sideWall', 'side', 'small', chipEdge(s)));
[[3, 12, 181], [3, 16, 182]].forEach(([w, h, s], i) => add(`overlay_wall_streak_0${i + 1}`, 'sideWall', 'side', 'small', streak(w, h, s), 'tint'));
[[5, 8, 183, false], [5, 10, 184, true]].forEach(([w, h, s, d], i) => add(`overlay_wall_discolour_0${i + 1}`, 'sideWall', 'side', 'small', stain(w, h, s, d, 0.9), 'tint'));
[185, 186].forEach((s, i) => add(`overlay_wall_notch_0${i + 1}`, 'sideWall', 'side', 'small', notch(s)));

// bottomEdge: 3 chips, 2 cracks, 2 tinted blocks
[191, 192, 193].forEach((s, i) => add(`overlay_bottom_chip_0${i + 1}`, 'bottomEdge', 'bottom', 'small', chipEdge(s)));
[[16, 5, 108], [13, 5, 194]].forEach(([w, h, s], i) => add(`overlay_bottom_crack_0${i + 1}`, 'bottomEdge', 'bottom', 'small', crack(w, h, s, false, i === 0)));
[[10, 5, 195, true], [8, 5, 196, false]].forEach(([w, h, s, d], i) => add(`overlay_bottom_block_0${i + 1}`, 'bottomEdge', 'bottom', 'small', tintedBlock(w, h, s, d), 'tint'));

// floor: 6 cracks, 4 worn patches, 2 scuffs, 2 stains, 2 sand scatters
[[14, 7, 141, false], [8, 16, 142, true], [18, 8, 143, false], [10, 11, 144, true], [20, 6, 145, false], [7, 14, 146, true]].forEach(([w, h, s, v], i) => add(`overlay_floor_crack_0${i + 1}`, 'floor', 'floorEdge', 'small', crack(w, h, s, v, i % 3 !== 1)));
[[12, 8, 151, false], [10, 10, 152, true], [14, 6, 153, false], [8, 11, 154, true]].forEach(([w, h, s, d], i) => add(`overlay_floor_wear_0${i + 1}`, 'floor', 'floorEdge', 'small', stain(w, h, s, d), 'tint'));
[[9, 4, 201], [8, 5, 202]].forEach(([w, h, s], i) => add(`overlay_floor_scuff_0${i + 1}`, 'floor', 'floorEdge', 'small', scuff(w, h, s)));
[[6, 6, 203], [8, 5, 204]].forEach(([w, h, s], i) => add(`overlay_floor_stain_0${i + 1}`, 'floor', 'floorEdge', 'small', stain(w, h, s, true, 1.2), 'tint'));
[[12, 7, 205], [9, 9, 206]].forEach(([w, h, s], i) => add(`overlay_floor_sand_0${i + 1}`, 'floor', 'floorEdge', 'small', sand(w, h, s, 'none'), 'tint'));

// corner: 3 sand strips, 4 corner dusts, generated rubble (4) + fragments (3)
add('overlay_sand_edge_01', 'corner', 'footH', 'small', sand(22, 4, 161, 'top'), 'tint');
add('overlay_sand_edge_02', 'corner', 'footV', 'small', sand(4, 22, 162, 'left'), 'tint');
add('overlay_sand_edge_03', 'corner', 'footH', 'small', sand(14, 5, 163, 'top'), 'tint');
[[211, false, false, 'tl'], [212, true, false, 'tr'], [213, false, true, 'bl'], [214, true, true, 'br']].forEach(([s, fx, fy, c]) => add(`overlay_corner_dust_${c}`, 'corner', `corner_${c}`, 'small', cornerDust(9, s, fx, fy), 'tint'));
for (const i of [1, 2, 3, 4]) { const img = gen(`overlay_corner_rubble_0${i}`); if (img) set.push({ name: `overlay_corner_rubble_0${i}`, zone: 'corner', place: 'corner', size: 'small', img, generated: true, kind: 'mark' }); }
for (const i of [1, 2, 3]) { const img = gen(`overlay_fragment_0${i}`); if (img) set.push({ name: `overlay_fragment_0${i}`, zone: 'corner', place: 'corner', size: 'small', img, generated: true, kind: 'mark' }); }

// big pieces (weathered rooms only, one per room): long cracks, a wide faded border, a big sand drift, two collapses
add('overlay_wall_crack_long_01', 'sideWall', 'side', 'big', crack(6, 16, 221, true, true)); // a side column segment beside the door is 17 authored px tall
add('overlay_hiero_fade_wide_01', 'topWall', 'border', 'big', stain(17, 7, 222, false), 'tint'); // the border beside the door is 18 authored px wide
add('overlay_floor_crack_long_01', 'floor', 'floorEdge', 'big', crack(22, 6, 223, false, true));
add('overlay_floor_crack_long_02', 'floor', 'floorEdge', 'big', crack(6, 22, 224, true, true));
add('overlay_floor_wear_big_01', 'floor', 'floorEdge', 'big', stain(20, 9, 225, false, 0.9), 'tint');
add('overlay_sand_drift_big_01', 'corner', 'footH', 'big', sand(24, 6, 226, 'top'), 'tint');
{ const a = gen('overlay_corner_rubble_02'), b = gen('overlay_fragment_03'), c = gen('overlay_corner_rubble_04'), d = gen('overlay_fragment_01');
  if (a && b) add('overlay_collapse_01', 'corner', 'corner', 'big', collapse(227, a, b));
  if (c && d) add('overlay_collapse_02', 'corner', 'corner', 'big', collapse(228, c, d)); }

for (const o of set) if (!o.generated) writeFileSync(`art/gen/${o.name}.png`, PNG.sync.write(o.img));

// registry for roomKit.ts (screen sizes = authored × 2)
const registry = set.map((o) => ({ name: o.name, zone: o.zone, place: o.place, size: o.size, kind: o.kind ?? 'mark', w: o.img.width * 2, h: o.img.height * 2 }));
writeFileSync('client/src/game/wearOverlays.json', JSON.stringify(registry, null, 2) + '\n');

// manifest: replace the overlay block
const manifest = JSON.parse(readFileSync('art/manifest.json', 'utf8'));
manifest.entries = manifest.entries.filter((t) => !(t.$comment ?? '').startsWith('Room kit ticket 9'));
for (const o of registry) {
  manifest.entries.push({ name: o.name, file: `${o.name}.png`, w: o.w, h: o.h, scale: 2, optional: true, $comment: `Room kit ticket 9: ${o.zone} wear, ${o.size} (${o.place})${set.find((s) => s.name === o.name).generated ? ', generated cut-out' : ', authored by scripts/wear-overlays.mjs'}.` });
}
writeFileSync('art/manifest.json', JSON.stringify(manifest, null, 2) + '\n');

const counts = registry.reduce((m, o) => ((m[o.zone] = (m[o.zone] ?? 0) + 1), m), {});
console.log(`${registry.length} overlays (${registry.filter((o) => o.size === 'big').length} big)`, counts);
