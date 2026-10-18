// Bob the Cat at 80 % (owner 2026-10-18: "it needs to be much smaller, still as detailed … cant you just resize it?").
// RD take 1 (48 × 48) → RD's own k-centroid pixel-art downscale to 38 × 38 (free edit tool; keeps both eyes, the ear colour,
// the collar and the tail curl, where nearest-neighbour merged the eyes) → `hero-pad64.mjs` → here: the four cream
// background specks trapped between his legs (row 39) cleared. Eyes (rows 25–26) and the whisker glint stay.
import fs from 'node:fs';
import { PNG } from 'pngjs';
const file = 'art/gen/candidates/hero_bob_the_cat-kc-still64.png';
const a = PNG.sync.read(fs.readFileSync(file));
for (const [x, y] of [[24, 39], [27, 39], [28, 39], [35, 39]]) a.data[(y * 64 + x) * 4 + 3] = 0;
fs.writeFileSync(file, PNG.sync.write(a));
console.log('cleaned', file);
