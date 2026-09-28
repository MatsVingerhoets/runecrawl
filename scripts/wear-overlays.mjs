#!/usr/bin/env node
/**
 * Authors the line-type wear overlays of the room kit (cracks, chips) deterministically from seeds:
 *   node scripts/wear-overlays.mjs  →  art/gen/overlay_*.png (authored size, transparent)
 * Retro Diffusion's cut-out style turns "a crack" into a rock; a crack is a 1px dark line in the kit's
 * joint colour with an occasional lit edge pixel, which a seeded random walk draws exactly on-palette.
 * Object-type overlays (rubble, pillar stump, sand) are generated instead (art/PROMPTS.md batch 7).
 */
import { writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';

const DARK = [0x2c, 0x1f, 0x10];
const DEEP = [0x36, 0x26, 0x15];
const LIT = [0x75, 0x5c, 0x3a];

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32);
}
const blank = (w, h) => new PNG({ width: w, height: h });
const put = (img, x, y, c) => {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const d = (y * img.width + x) * 4;
  img.data[d] = c[0]; img.data[d + 1] = c[1]; img.data[d + 2] = c[2]; img.data[d + 3] = 255;
};

/** A crack: a random walk biased along (dx,dy) with a side branch, dark core, one lit edge pixel every few steps. */
function crack(w, h, seed, dir, len, branchAt) {
  const r = rng(seed);
  const img = blank(w, h);
  const walk = (x, y, dx, dy, n) => {
    for (let i = 0; i < n; i++) {
      put(img, x, y, i % 3 === 0 ? DEEP : DARK);
      if (r() < 0.18) put(img, x - dy, y + dx, LIT); // an occasional lit edge pixel
      const wobble = r();
      if (Math.abs(dx) > Math.abs(dy)) { x += dx; y += wobble < 0.3 ? -1 : wobble < 0.6 ? 1 : 0; }
      else { y += dy; x += wobble < 0.3 ? -1 : wobble < 0.6 ? 1 : 0; }
      if (i === branchAt) walk(x, y, Math.abs(dx) > Math.abs(dy) ? dx : (r() < 0.5 ? 1 : -1), Math.abs(dx) > Math.abs(dy) ? (r() < 0.5 ? 1 : -1) : dy, Math.floor(n / 3));
    }
  };
  walk(dir[0] > 0 ? 1 : dir[1] > 0 ? Math.floor(w / 2) : 1, dir[1] > 0 ? 1 : Math.floor(h / 2), dir[0], dir[1], len);
  return img;
}

/** A chipped block corner: a small dark wedge with a lit rim, as if a corner broke off. */
function chip(seed) {
  const r = rng(seed);
  const img = blank(6, 6);
  const n = 3 + Math.floor(r() * 2);
  for (let y = 0; y < n; y++) for (let x = 0; x < n - y; x++) put(img, x, y, (x + y) % 2 ? DEEP : DARK);
  for (let i = 0; i <= n; i++) put(img, i, n - i, LIT);
  return img;
}

/** Faded glyph patch: a soft translucent lighter stain over the carved border (alpha 96), irregular edge. */
function fade(w, h, seed) {
  const r = rng(seed);
  const img = blank(w, h);
  const cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x - cx) / (w / 2), (y - cy) / (h / 2));
    if (d < 0.9 && r() > d * 0.6) { const i = (y * w + x) * 4; img.data[i] = 0x75; img.data[i + 1] = 0x5c; img.data[i + 2] = 0x3a; img.data[i + 3] = 90; }
  }
  return img;
}

const out = {
  overlay_wall_crack_01: crack(6, 14, 11, [0, 1], 12, 5), // vertical, for a side wall column
  overlay_wall_crack_02: crack(14, 5, 12, [1, 0], 12, 6), // horizontal, for the top ledge / bottom band
  overlay_wall_chip_01: chip(13),
  overlay_hiero_fade_01: fade(14, 7, 14),
  overlay_floor_crack_01: crack(16, 10, 15, [1, 0], 14, 5),
};
for (const [name, img] of Object.entries(out)) {
  writeFileSync(`art/gen/${name}.png`, PNG.sync.write(img));
  let n = 0; for (let i = 3; i < img.data.length; i += 4) if (img.data[i]) n++;
  console.log(name, img.width + '×' + img.height, n, 'px');
}
