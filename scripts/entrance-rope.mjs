// board-hd-06: the entrance rope sprite (owner 2026-10-26: "the top right is perfect") — RD's rope from its room concept
// (PROMPTS row 79, take 1), cut out as drawn by scripts/entrance-rope-cut.mjs (DARK=200, a floor-mortar bit beside the
// hanging part removed) → art/gen/candidates/entrance-rope-c2-1-cut.png. Here: its top 51 rows of straight hanging rope
// are dropped so the open curve lies where the mobs stand; the sprite's top row sits on the cell's top edge (ROPE_AT in
// client/src/game/entranceShaft.ts). Pixels untouched. node scripts/entrance-rope.mjs → art/gen/ambience_entrance_rope.png
import fs from 'node:fs'; import { PNG } from 'pngjs';
const TOP = 51;
const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/entrance-rope-c2-1-cut.png'));
const out = new PNG({ width: src.width, height: src.height - TOP });
src.data.copy(out.data, 0, TOP * src.width * 4);
fs.writeFileSync('art/gen/ambience_entrance_rope.png', PNG.sync.write(out));
console.log('art/gen/ambience_entrance_rope.png', out.width, 'x', out.height);
