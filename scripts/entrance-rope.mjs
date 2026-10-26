// board-hd-06: the entrance rope sprite — RD's small J-curve (owner 2026-10-26: "the floor stuff needs to be half in width",
// option 3): the room concept of PROMPTS row 80 with its rope made thicker by an RD image_edit (row 83,
// art/gen/candidates/entrance-shaft-edit6.png), cut out as drawn by scripts/entrance-rope-cut.mjs (REGION=40,0,120,120)
// → art/gen/candidates/entrance-rope-c6-cut.png (38 × 109 at concept (60, 0)). Here: its top 28 rows of straight hanging
// rope are dropped so the curve lies where the mobs stand; the sprite's top row sits on the cell's top edge (ROPE_AT in
// client/src/game/entranceShaft.ts). Pixels untouched. node scripts/entrance-rope.mjs → art/gen/ambience_entrance_rope.png
import fs from 'node:fs'; import { PNG } from 'pngjs';
const TOP = 28;
const src = PNG.sync.read(fs.readFileSync('art/gen/candidates/entrance-rope-c6-cut.png'));
const out = new PNG({ width: src.width, height: src.height - TOP });
src.data.copy(out.data, 0, TOP * src.width * 4);
fs.writeFileSync('art/gen/ambience_entrance_rope.png', PNG.sync.write(out));
console.log('art/gen/ambience_entrance_rope.png', out.width, 'x', out.height);
