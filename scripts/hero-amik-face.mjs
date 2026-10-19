// Sir Amik Varze (team-characters-roster, owner 2026-10-19: "his face is really mangled"): RD's 6-px face had a dark,
// a white and a grey pixel side by side for eyes, a ragged circlet and a gap in the goatee. A few pixels set in the take's
// OWN colours (no new colours): two dark eyes with skin between, the circlet one even band, a moustache line over a narrow goatee.
// Usage: node scripts/hero-amik-face.mjs <still64 in> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out] = process.argv.slice(2);
const a = PNG.sync.read(fs.readFileSync(src));
const set = (pts, rgb) => { for (const [x, y] of pts) a.data.set([...rgb, 255], (y * a.width + x) * 4); };
const SKIN = [187, 143, 99], DARK = [61, 43, 6], BEARD = [67, 55, 23], BAND = [215, 205, 205];
set([[30, 17], [32, 17]], DARK); // eyes
set([[31, 17]], SKIN); // nose bridge between them (was white + grey)
set([[29, 16]], BAND); // circlet: one even band x29–32
set([[32, 20]], BEARD); // moustache across x30–32
set([[30, 21]], BEARD); // goatee closed (was a skin gap)
// a moustache line (row 20, x29–32) over a narrow pointed goatee (x30–31, rows 21–22) instead of a dark block: the jaw
// pixels beside the goatee take the face's own shaded skin
set([[29, 21], [29, 22]], [162, 128, 100]);
set([[32, 21]], [177, 134, 108]);
fs.writeFileSync(out, PNG.sync.write(a));
