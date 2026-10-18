// Owner hand cut (2026-10-18, "take take 1 and update the hat"): the Wise Old Man's pointed RD wizard hat → his blue
// party-hat crown, drawn in take 1's own outline + blues; every other pixel of the RD take stays as generated.
import fs from 'node:fs';
import { PNG } from 'pngjs';
const src = 'art/gen/candidates/hero_wise_old_man-take1.png', out = 'art/gen/candidates/hero_wise_old_man-take1-hat.png';
const img = PNG.sync.read(fs.readFileSync(src));
const C = { '.': [254, 254, 254], c: [6, 8, 14], e: [7, 128, 234], d: [13, 79, 205] }; // the take's background, outline, light + dark blue
const HAT = [ // x 21–31, rows 3–9; the crown sits on the head (skin from row 10)
  '.c...c...c.',
  'cec.cec.cec',
  'ceeceedcedc',
  'ceeeeeddedc',
  'ceeeeeedddc',
  'ceeeeeddddc',
  'ccccccccccc',
];
const set = (x, y, k) => { const i = (y * img.width + x) * 4; [img.data[i], img.data[i + 1], img.data[i + 2]] = C[k]; img.data[i + 3] = 255; };
for (let y = 0; y <= 9; y++) for (let x = 16; x <= 36; x++) set(x, y, '.'); // the old hat away
HAT.forEach((row, r) => [...row].forEach((k, i) => { if (k !== '.') set(21 + i, 3 + r, k); }));
fs.writeFileSync(out, PNG.sync.write(img));
console.log('wrote', out);
