// Bob the Cat at 80 % (owner 2026-10-18: "it needs to be much smaller, still as detailed … cant you just resize it?").
// RD take 1 (48 × 48) → RD's own k-centroid pixel-art downscale to 38 × 38 (free edit tool; keeps both eyes, the ear colour,
// the collar and the tail curl, where nearest-neighbour merged the eyes) → `hero-pad64.mjs` → here: the four cream
// background specks trapped between his legs (row 39) cleared. Eyes (rows 25–26) and the whisker glint stay.
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { execFileSync } from 'node:child_process';
const file = 'art/gen/candidates/hero_bob_the_cat-kc-still64.png';
execFileSync('node', ['scripts/hero-pad64.mjs', 'art/gen/candidates/hero_bob_the_cat-take1-kc38.png', file], { stdio: 'inherit' }); // always from the downscale
const a = PNG.sync.read(fs.readFileSync(file));
for (const [x, y] of [[24, 39], [27, 39], [28, 39], [35, 39]]) a.data[(y * 64 + x) * 4 + 3] = 0;
// eyes (owner: "the cats eyes are a bit fucked"): redrawn in take 1's own colours — two eyes, each a pale half and a dark
// pupil (2 × 2), fur between them; the stray whisker speck outside the outline goes
const set = (x, y, [r, g, b]) => { const i = (y * 64 + x) * 4; a.data[i] = r; a.data[i + 1] = g; a.data[i + 2] = b; a.data[i + 3] = 255; };
const PALE = [222, 221, 201], PUPIL = [4, 1, 0], FUR = [49, 48, 60];
for (const y of [25, 26]) { set(35, y, PALE); set(36, y, PUPIL); set(37, y, FUR); set(38, y, FUR); set(39, y, PALE); set(40, y, PUPIL); }
a.data[(29 * 64 + 44) * 4 + 3] = 0;
fs.writeFileSync(file, PNG.sync.write(a));
console.log('cleaned', file);
