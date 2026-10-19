// Thurgo (team-characters-roster; owner OK'd the k-centroid 40 px still, 2026-10-19): the downscale thinned his boot
// outlines. The missing outline pixels are put back in the take's own black (0,1,1) — nothing else changes.
// Usage: node scripts/hero-thurgo-boots.mjs <still64 in> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out] = process.argv.slice(2);
const a = PNG.sync.read(fs.readFileSync(src));
const ink = (x, y) => { const i = (y * a.width + x) * 4; a.data.set([0, 1, 1, 255], i); };
for (let y = 45; y <= 48; y++) { ink(19, y); ink(26, y); ink(29, y); } // left boot both sides, right boot's left side
for (let x = 20; x <= 25; x++) ink(x, 48); // left boot's sole, on the same floor row as the right boot's
ink(36, 45); // a pale speck on the right boot's top corner
fs.writeFileSync(out, PNG.sync.write(a));
