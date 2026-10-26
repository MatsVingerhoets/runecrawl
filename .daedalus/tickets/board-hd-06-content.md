---
title: Regenerate all room content sprites in HD
status: doing
created: 2026-10-11
updated: 2026-10-23
---

Owner 2026-10-17: **every content sprite needs work** — part of the Board HD redesign (detailed RD artwork, as done for the floor and the items). Today's hand-authored content-kit sprites are stand-ins until then: entrance, chest closed + open, the breathing mimic (`content_mimic_f*`, approved "for now"), key, skeleton and other enemies, plus special-room art (`room-types-17`). Spec `art/BOARD-HD.md` (loudest layer, item-icon richness); the approved HD room is the reference. RD rules: cost estimate first, one sprite at a time, never edit RD output.

Acceptance criteria:
- [ ] list of every content sprite to redo agreed with the owner (incl. the mimic's idle loop: RD animation or the script loop on an HD chest)
- [ ] each sprite approved in a real room, installed untouched
- [ ] placement rules of `CONTENT-KIT.md` §5b still met

2026-10-17: owner folded `room-types-17` (special-room art) into this round — the special-room sprites are made in this RD style first (anvil first), then the rest of the content.

2026-10-22: the chest goes first (owner asked during `anim-01-chest-open`, pending the go): closed chest ~40 × 36, then the open state from an RD lid-opening animation of the approved closed chest (its last frame), so the board's open chest and the opening match. The mimic shares the chest's look.

2026-10-23: owner OK'd the closed-chest prompt ("go ahead with this"). Take 2 (PROMPTS batch 19 row 43) installed for review as `content_chest_02` (42 × 40, board shadow, `chestClosed` prefers it); take 1 not shown (three-quarter, blotchy brass). Next once approved: the lid-opening RD animation of it, whose last frame = `content_chest_open_02`; the mimic follows the chest's look.

2026-10-23: **closed chest APPROVED** (owner: "yes i like this alot"): `content_chest_05` 26 × 20 = rd_tile__tile_object take 12 (PROMPTS batch 19 row 49) + a scripted 1-px #1e1610 outline (`outline` in content-props). The road there: rd_pro takes were too big (~40 px, as tall as the hero) and crop on small canvases; the room-stone palette made it blend into the floor. Next: the open chest + the lid opening for this chest (anim-01).

2026-10-23: HD mimic — owner reference + our chest via rd_pro, shrunk with tile_object (PROMPTS batch 19 rows 56–57); owner picked take 1 → `content_mimic_06` (31 × 28, outline, contour shadow under the slanted bottom), live in mimic rooms (https://runecrawl-dev.matsv.me/art/mimic-board-v1.png). Next: RD breathing loop of it (prompt + cost to the owner first), replacing the kit `content_mimic_f*` loop.

2026-10-23: the HD mimic breathes on the board (RD subtle_motion take 1, teeth held still by `scripts/mimic-breathe-fix.mjs`, 1-px lid, 6 fps; owner: "yea this is workable", "i like the right one the most"). Replaces the kit `content_mimic_f*` loop wherever the art exists (chest mimic + bait mimic).

2026-10-23: owner approved the breathing HD mimic on the board ("looks good!"). Chest (closed, rays opening, open) and mimic (still + loop) are DONE. Still on the kit stand-ins: entrance, key, skeleton/enemies; next = agree the order with the owner.

2026-10-23: the key is out of scope: keys became runes (2026-10-14) and the server never sends `reward: key` (only the preview fixture shows `content_key_01`). Owner asked whether it is still needed → proposed to drop it from this list and remove the dead `reward`/key path in board-hd-09 cleanup.

2026-10-23: owner OK'd dropping the key (removal of the dead key path → board-hd-09).

2026-10-25: owner: "i would like to work on the entrance first" (before board-hd-09). Today's stand-in: `content_entrance_01`, a half-size 20 × 16 stairwell drawn at 2× (https://runecrawl-dev.matsv.me/art/entrance-today.png). Proposed concepts (A stairwell down in HD, B a sealed stone hatch with a scarab/ankh carving, C a small pyramid-doorway shrine against the back wall per BOARD-HD §content) and a draft A prompt on the chest recipe (rd_tile__tile_object 32 × 32, 2 takes, $0.12 checked, wall-stone palette + scripted 1-px outline). Awaiting the owner's pick and prompt OK.

2026-10-25: owner: "try A and C" → sent (PROMPTS batch 19 rows 72–73, rd_tile__tile_object 32 × 32, 2 takes each, $0.24, balance $2.07). Palettes `entrance_palette.png` (white + outline + 2 near-blacks + 10 wall stones + 2 light sand) and `_glyph` (+ 2 glyph teals). A take 1 (28 × 28): clean stairwell, steps readable — my pick; A take 0 rougher rim. C: both read as sand mounds at board size, and used the palette's white as highlights (shown with white → #c19971, scripted). Captures /art/entrance-takes-8x.png, /art/entrance-takes-room.png (TL A1, TR A0, BL C0, BR C1; 1-px outline as the chest). Awaiting the owner.

2026-10-25: owner on C: "i tought you would move the entrance inside the top wall. It needs to look like the user came from outside and going inwards" — the takes pointed the wrong way (a hole/building you go INTO). New direction (spec proposed, awaiting the owner): no centre sprite; the entrance room's top wall gets an outside doorway — the north-doorway shape (`wall_top_door_01.pix`, 80 × 24 opening) as a text-map variant whose opening shows bright daylight / desert sand, plus a daylight pool spilling onto the floor (code-drawn like the sconce glow). Catch: the catacombs start (0,7) has a north door (sewers 0,0 and volcano 9,0 are free) — options: put its outside door in the west wall (board edge), or keep the start's north side closed in generation (changes that maze), or move the start. Rows 72–73 takes parked.

2026-10-25: owner afraid of "the door shenanigans all over again" → options without wall/door work; owner picked 1: a daylight shaft from a hole in the ceiling + a rope down into the sunlit patch, dust motes in the beam. Still mock (`scripts/entrance-mock.mjs`, variant c): code-drawn warm light (#ffcf7a, screen blend so it brightens, never greys; stepped beam x 80 ±13–18 fading up, stepped ellipse patch 30 × 15 at (80, 66)), a 2-px outlined hemp rope from the cell top at x 79 landing in the patch with a slack tail curving right. Tried: mix blend (read as grey fog), a coil ring (read as a hoop). Capture /art/entrance-shaft-v1.png (4× + board 1× / 2×). Awaiting the owner; then board wiring (start rooms, no centre sprite) + motion (motes drift) shown live.

2026-10-25: owner: "a good start but im not completely convinced … bottom part is weird, make it curl a few times or make it not curl at all. also make the light less bright" → v2 (`entrance-mock.mjs` d / e): softer light (#ffc870, beam ×1.0 and patch ×0.85 of the stepped alphas, screen blend); d = the rope straight down to the floor with a frayed end, e = it lands in a loose pile of three overlapping loops. Capture /art/entrance-shaft-v2.png (d left, e right, board size on the far right). Awaiting the owner's pick.

2026-10-25: owner: "let Rd have a crack at it" → two prompts drafted, not sent (awaiting the owner's prompt OK): (1) the rope as a prop, `entrance-rope-take1.json`, rd_tile__tile_object 32 × 80, 2 takes, $0.12, palette `rope_palette.png` (white + outline + 10 wall stones + 2 sand + 4 hemp tones); (2) a whole-room concept of shaft + rope, `entrance-shaft-concept1.json`, rd_pro__topdown 160 × 160 with the empty start room as reference, 1 take, $0.18 — for the look only (light stays code-drawn, floors vary).

2026-10-25: owner: "both" → sent (PROMPTS rows 74–75, $0.30, balance $1.77). Rope prop (tile_object 32 × 80): take 0 = fine hanging rope but the pile is a blob; take 1 = frayed broom end with white specks — neither usable as is. Room concept (rd_pro__topdown 160 × 160, empty start room as reference): a strong look — a cone of light widening to the floor, a bright oval patch, a thin rope landing in a loose tangle of loops; at board scale (1 px = 1 board px). Captures /art/entrance-rd-take1.png (rope takes at 6× + concept at 3×), /art/entrance-rd-concept-4x.png. Proposed: cut the rope out of the concept (already board size) + reshape the code light to its cone, softer; or a rope retake. Awaiting the owner.

2026-10-25: owner on the RD concept: "looks really good. useable atleast" → v3: the rope cut out of the concept as RD drew it (`scripts/entrance-rope-cut.mjs` → `entrance-rope-cut1.png`, 59 × 125: light pixels between outline pixels + their outline, largest piece only), lifted 27 px so its tangle sits above the hero's spot; code light in the concept's shape (`entrance-mock.mjs f`: a cone from half-width 22 at the top to an oval patch 44 × 15 at (82, 88), screen blend #ffc870, `LIGHT` = strength). Capture /art/entrance-shaft-v3.png: LIGHT 1.5, LIGHT 2, the RD concept; board size below. Awaiting the owner's pick of strength.

2026-10-25: owner: "i like the most right one for colors. the rope takes too much space … scale it to like 0.7" → v4: light measured from the concept per channel (screen of #ffc077: core 0.65, rim 0.40, patch 0.65 / rim 0.46; `G=1 entrance-mock.mjs f`); rope through RD `k_centroid_downscale` 59 × 125 → 41 × 88 ($0.001, on magenta, keyed out → `entrance-rope-kc70.png`), its tangle on the patch, the hanging line carried up to the cell top by repeating its own top 8 rows, + the chest's 1-px #1e1610 outline (the 0.7 rope lost most of its own and vanished into the lit floor). Capture /art/entrance-shaft-v4.png (v4 | concept | board size). The tangle reads denser at 0.7. Awaiting the owner.

2026-10-25: owner (with the concept attached): "this rope design is the best lets stop with all others and continue from this. make the light way less bright. and scale it to 0.8" → the concept's rope only from now on (stairwell / pyramid / hand rope / RD rope-prop takes dropped). v5: the cut through RD `k_centroid_downscale` 59 × 125 → 47 × 100 ($0.001, `entrance-rope-kc80.png`), tangle centred on the patch, no added outline (it reads under the dimmer light); light = the concept's measured colour at 0.4 of its strength (`G=1 K=0.4 ROPE=80 OUTLINE=0 node scripts/entrance-mock.mjs <room> <out> f`). Capture /art/entrance-shaft-v5.png (4× + board 1× / 2×). Awaiting the owner; then the board.

2026-10-25: owner: "undo the scale, the brighness is fine and move the rope more to the top of the room like where the mobs sit" → v6: the concept's rope at full size again (`entrance-rope-cut1.png`, 59 × 125), lifted 52 px so its tangle (y ≈ 47–75) sits in the enemy lane (contact (80, 80)); the light's patch moves with it (centre (82, 63), 44 × 15), cone above it; strength unchanged (K 0.4). `G=1 K=0.4 ROPE=full LIFT=52 node scripts/entrance-mock.mjs <room> <out> f`. Capture /art/entrance-shaft-v6.png. Awaiting the owner; then the board.

2026-10-25: owner: "send the rope to RD tell it it looks good but is a bit too much" → RD image_edit (PROMPTS row 76, $0.18; a first identical call's $0.18 was lost to a script bug, fixed). Result: the same hanging rope landing in a tidy symmetric figure-8 (two loops). Capture /art/entrance-rope-edit1-room.png (v6 tangle | edit | board size). Awaiting the owner.

2026-10-25: owner agreed the figure-8 is too tidy → RD image_edit take 2 (row 77, $0.18, balance $1.23): two loose uneven loops + a tail, calmer than the concept's tangle, still natural. Capture /art/entrance-rope-edit2-room.png (v6 | take 2 | board size | RD's raw output). Awaiting the owner.

2026-10-26: owner on take 2: "its getting better but the rope is cut in half and it looks weird". Checked: the cut (top 52 rows dropped by the lift) only removes straight rope, splicing them out of the middle instead looks identical; the rope's edges are outlined on both sides (8 px without). Asked the owner where it reads cut (top edge of the room vs a strand in the pile).

2026-10-26: owner: "if you look closely you can see 2 rope ends" (a strand inside the pile stopped mid-air at its top, cut-x 36–37 y 103). Scripted fix, no RD: that strand carried 2 rows up with its own pixels (rows 105/106 → 103/102, x 35–38) so it meets the strand above and tucks under it → `entrance-rope-edit2-fix.png`. Before/after /art/entrance-rope-end-fix.png (8×), room /art/entrance-shaft-v7.png. Awaiting the owner.
