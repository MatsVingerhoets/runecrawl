#!/usr/bin/env node
/**
 * The room kit's wear-overlay set (room-kit ticket 9; owner 2026-09-28: "many small subtle variants,
 * three categories"). Run after changing anything here or after dropping a new generated cut-out in:
 *
 *   node scripts/wear-overlays.mjs
 *     → art/gen/overlay_*.png            the authored overlays (seeded, deterministic, on-palette)
 *     → client/src/game/wearOverlays.json  every overlay (authored + generated) with its category,
 *                                          placement family and authored size — roomKit.ts reads it
 *     → art/manifest.json                  the overlay entries (replaced as a block)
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

/** A crack: a random walk biased along (dx,dy), dark core, a lit edge pixel now and then, optional side branch. */
function crack(w, h, seed, vertical, branch) {
  const r = rng(seed);
  const img = blank(w, h);
  const walk = (x, y, dx, dy, n, canBranch) => {
    for (let i = 0; i < n; i++) {
      put(img, x, y, i % 3 === 0 ? DEEP : DARK);
      if (r() < 0.18) put(img, x - dy, y + dx, LIT);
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
  const wide = 3 + Math.floor(r() * 3), deep = 2 + Math.floor(r() * 2);
  const img = blank(wide + 1, deep + 1);
  for (let y = 0; y < deep; y++) for (let x = 0; x < wide - y; x++) put(img, x, y, (x + y) % 2 ? DEEP : DARK);
  for (let x = 0; x < wide; x++) put(img, x, Math.max(0, deep - 1 - Math.floor(x / 2)), r() < 0.7 ? LIT : DARK);
  return img;
}

/** A damaged block corner: a dark wedge where the corner broke off, lit along the new edge. */
function blockCorner(seed) {
  const r = rng(seed);
  const n = 3 + Math.floor(r() * 3);
  const img = blank(n + 1, n + 1);
  for (let y = 0; y < n; y++) for (let x = 0; x < n - y; x++) put(img, x, y, (x + y) % 2 ? DEEP : DARK);
  for (let i = 0; i <= n; i++) put(img, i, n - i, LIT);
  return img;
}

/** A faded carving: a soft translucent lighter stain with a ragged edge, over the hieroglyph border. */
function fade(w, h, seed) {
  const r = rng(seed);
  const img = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - w / 2 + 0.5) / (w / 2), (y - h / 2 + 0.5) / (h / 2));
    if (d < 0.95 && r() > d * 0.55) put(img, x, y, LIT, 70 + Math.floor(r() * 40));
  }
  return img;
}

/** A worn floor patch: a translucent irregular blotch, lighter (polished) or darker (stained). */
function wornPatch(w, h, seed, darker) {
  const r = rng(seed);
  const img = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - w / 2 + 0.5) / (w / 2), (y - h / 2 + 0.5) / (h / 2));
    if (d < 1 && r() > d * 0.7) put(img, x, y, darker ? DEEP : LIT, darker ? 40 + Math.floor(r() * 30) : 45 + Math.floor(r() * 35));
  }
  return img;
}

/** Sand buildup: light grains densest against the wall side (the top row for a horizontal strip, the left column for a vertical one). */
function sand(w, h, seed, vertical) {
  const r = rng(seed);
  const img = blank(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = vertical ? x / w : y / h; // 0 at the wall
    if (r() < 0.75 * (1 - t) ** 2) put(img, x, y, r() < 0.8 ? SAND : LIT, 110 + Math.floor(r() * 110));
  }
  return img;
}

// --- the set: name → { category, place, img }.  place = slot family in roomKit.ts
const set = [];
const add = (name, category, place, img) => set.push({ name, category, place, img });

// wall: 8 cracks (4 vertical for the side columns, 4 horizontal for the ledge / bottom band)
[[5, 10, 101], [5, 12, 102], [6, 8, 103], [5, 14, 104]].forEach(([w, h, s], i) => add(`overlay_wall_crack_0${i + 1}`, 'wall', 'side', crack(w, h, s, true, i % 2 === 0)));
[[10, 4, 105], [12, 4, 106], [9, 5, 107], [14, 5, 108]].forEach(([w, h, s], i) => add(`overlay_wall_crack_0${i + 5}`, 'wall', 'band', crack(w, h, s, false, i % 2 === 1)));
// wall: 5 chipped edges, 4 damaged block corners, 4 faded carvings
[111, 112, 113, 114, 115].forEach((s, i) => add(`overlay_wall_chip_0${i + 1}`, 'wall', 'anyWall', chipEdge(s)));
[121, 122, 123, 124].forEach((s, i) => add(`overlay_wall_corner_0${i + 1}`, 'wall', 'side', blockCorner(s)));
[[10, 7, 131], [14, 7, 132], [8, 7, 133], [12, 6, 134]].forEach(([w, h, s], i) => add(`overlay_hiero_fade_0${i + 1}`, 'wall', 'border', fade(w, h, s)));
// floor: 6 cracks, 4 worn patches
[[10, 6, 141, false], [7, 12, 142, true], [14, 7, 143, false], [8, 8, 144, true], [16, 5, 145, false], [6, 10, 146, true]].forEach(([w, h, s, v], i) => add(`overlay_floor_crack_0${i + 1}`, 'floor', 'floorEdge', crack(w, h, s, v, i % 3 !== 1)));
[[12, 8, 151, false], [10, 10, 152, true], [14, 6, 153, false], [8, 11, 154, true]].forEach(([w, h, s, d], i) => add(`overlay_floor_wear_0${i + 1}`, 'floor', 'floorEdge', wornPatch(w, h, s, d)));
// corner / edge: 3 sand strips (authored) + the generated rubble and fragments (registered below)
add('overlay_sand_edge_01', 'corner', 'footH', sand(22, 4, 161, false));
add('overlay_sand_edge_02', 'corner', 'footV', sand(4, 22, 162, true));
add('overlay_sand_edge_03', 'corner', 'footH', sand(14, 5, 163, false));

for (const o of set) writeFileSync(`art/gen/${o.name}.png`, PNG.sync.write(o.img));

// generated cut-outs (already cropped to their opaque box): registered when the file exists
const generated = [
  ...[1, 2, 3, 4].map((i) => [`overlay_corner_rubble_0${i}`, 'corner', 'corner']),
  ...[1, 2, 3].map((i) => [`overlay_fragment_0${i}`, 'corner', 'corner']),
];
for (const [name, category, place] of generated) {
  if (!existsSync(`art/gen/${name}.png`)) continue;
  const img = PNG.sync.read(readFileSync(`art/gen/${name}.png`));
  set.push({ name, category, place, img, generated: true });
}

// registry for roomKit.ts (screen sizes = authored × 2)
const registry = set.map((o) => ({ name: o.name, category: o.category, place: o.place, w: o.img.width * 2, h: o.img.height * 2 }));
writeFileSync('client/src/game/wearOverlays.json', JSON.stringify(registry, null, 2) + '\n');

// manifest: replace the overlay block
const manifest = JSON.parse(readFileSync('art/manifest.json', 'utf8'));
manifest.entries = manifest.entries.filter((t) => !(t.$comment ?? '').startsWith('Room kit ticket 9'));
for (const o of registry) {
  manifest.entries.push({ name: o.name, file: `${o.name}.png`, w: o.w, h: o.h, scale: 2, optional: true, $comment: `Room kit ticket 9: ${o.category} wear (${o.place})${set.find((s) => s.name === o.name).generated ? ', generated cut-out' : ', authored by scripts/wear-overlays.mjs'}.` });
}
writeFileSync('art/manifest.json', JSON.stringify(manifest, null, 2) + '\n');

const counts = registry.reduce((m, o) => ((m[o.category] = (m[o.category] ?? 0) + 1), m), {});
console.log(`${registry.length} overlays`, counts);
