// board-hd-06: the entrance rope sprite (owner 2026-10-26: "the top right is perfect" … "i want exactly this one … but just
// less wide") — RD's rope from its room concept (PROMPTS row 79, take 1), cut out as drawn by scripts/entrance-rope-cut.mjs
// (DARK=200, a floor-mortar bit beside the hanging part removed) → art/gen/candidates/entrance-rope-c2-1-cut.png. Here:
// its top 51 rows of straight hanging rope are dropped so the open curve lies where the mobs stand, and the curve is made
// narrower by leaving out evenly spread whole columns, only where every crossing of the rope runs sideways (≤ 5 px tall), so
// the hanging part, both turns and the frayed end keep RD's pixels; no pixel is changed or resampled. The sprite's top row
// sits on the cell's top edge (ROPE_AT in client/src/game/entranceShaft.ts). node scripts/entrance-rope.mjs
import fs from 'node:fs'; import { PNG } from 'pngjs';
const TOP = 51;
/** [first, last, how many to leave out] — sprite columns (after the crop) with sideways rope only */
const NARROW = [[7, 21, 10], [31, 36, 3], [47, 52, 3]];
const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/entrance-rope-c2-1-cut.png'));
// the cut missed RD's rope where the left turn meets the upper arm (no dark outline against the bright floor there; owner
// 2026-10-26: "the piece in the red circle is broken"): copy those pixels back from the concept as drawn (the cut sits at (51, 0))
const concept = PNG.sync.read(fs.readFileSync('art/gen/candidates/entrance-shaft-concept2-1.png')), AT = [51, 0];
for (const [x, y] of [[1, 104], [2, 104], [0, 105], [1, 105], [2, 105], [3, 105]]) {
  concept.data.copy(src.data, (y * src.width + x) * 4, ((y + AT[1]) * concept.width + x + AT[0]) * 4, ((y + AT[1]) * concept.width + x + AT[0]) * 4 + 4);
}
const drop = new Set();
for (const [a, b, n] of NARROW) for (let i = 0; i < n; i++) drop.add(a + Math.floor(((i + 0.5) * (b - a + 1)) / n));
const keep = [...Array(src.width).keys()].filter((x) => !drop.has(x));
const out = new PNG({ width: keep.length, height: src.height - TOP });
keep.forEach((sx, x) => { for (let y = 0; y < out.height; y++) src.data.copy(out.data, (y * out.width + x) * 4, ((y + TOP) * src.width + sx) * 4, ((y + TOP) * src.width + sx) * 4 + 4); });
fs.writeFileSync('art/gen/ambience_entrance_rope.png', PNG.sync.write(out));
console.log('art/gen/ambience_entrance_rope.png', out.width, 'x', out.height);
