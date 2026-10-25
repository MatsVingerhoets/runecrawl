---
title: Redo room rubble and wear in HD
status: done
created: 2026-10-11
updated: 2026-10-25
---

Owner 2026-10-17: the rubble in the rooms needs to be redone as part of the Board HD redesign (detailed RD artwork, like the floor and items). The 77 half-size wear overlays clash with the 1× art: replace them with a small generated set (`art/BOARD-HD.md` §5 row 5).

Acceptance criteria:
- [x] ~~new rubble / wear set generated~~ → replaced by room ambience (owner 2026-10-23), each piece approved in a real room: A sconces, C sand trickle, D scarab (B parked, E rejected)
- [x] old half-size overlays no longer drawn (and removed)

2026-10-23: owner: "the rubble and the cracks in the rooms should be updated" (next after the HD chest + mimic). Today: https://runecrawl-dev.matsv.me/art/wear-today.png — 77 half-size overlays, the floor rubble reads as a blurry blob. Proposed plan (awaiting the owner): replace them with a few RD pieces made like the chest (rd_tile__tile_object, small, own palette), one at a time, each approved in a real room: 1) floor rubble pile, 2) floor crack, 3) wall crack / chip, 4) corner rubble; the wear-level rules (zones, never mid-floor, sparse) stay. Piece 1 prompt drafted: `art/gen/candidates/wear-rubble-take1.json` (24 × 16, 2 takes, $0.12).

2026-10-23: owner OK'd the plan. Piece 1 take 1 (PROMPTS row 60): too pale; retake with the wall-stone palette drafted.

2026-10-23: owner: "it does not need to be rubble … other ideas that we can put in the rooms to make them feel more cohesive or alive". Rubble takes 1–3 parked (rows 60–61). Ideas proposed (awaiting the owner's pick): A) wall sconces with a flame loop + a warm light pool (reuses the boss brazier loop + ROOM_LIGHT); B) sand drifts along the wall foot / in floor corners; C) a falling-sand trickle from a top-wall crack (rare); D) scarabs crossing along a wall foot now and then; E) small clay jars / canopic jars in a corner. All RD with hd_wall_stone_palette (+ accents), sparse, never mid-floor; the old 77 overlays retire either way.

2026-10-23: owner likes A–D, not E. Order: A sconce (+ flame loop + light pool) → B sand drifts → C sand trickle → D scarab. A step 1 drafted: `art/gen/candidates/ambience-sconce-take1.json` (tile_object 16 × 24, 2 takes, $0.12, palette `sconce_palette.png` = white + outline + the 10 wall stones + the chest brass + 4 flame tones); placed in the top wall band between two glyph panels. Awaiting the owner.

2026-10-24: A done pending the owner's look: sconce pairs on the board (one room in 3, not with a north door) with a stepped warm glow. Next: B sand drifts.

2026-10-24: owner: sconces "look great" → A DONE. B (sand drifts) prompt drafted.

2026-10-24: B sand drifts: rd_pro__topdown with room refs + wall palette gave a tiny block (32 × 16) and one-colour wedges (48 × 24); owner: "absolute garbage, its just a flat brown spot". Parked; $0.54 spent.

2026-10-24: C sand trickle: RD still (row 66) too big/messy; owner wants "periodically small streams" → board-drawn 1-px grain prototype at /art/trickle-live.html, awaiting the owner.

2026-10-24: C on the board (dev builds only): sandTrickle.ts + trickleTicker; awaiting the owner. Then event triggers.

2026-10-24: owner: never more streams at once, but more spots → one pour schedule per sandy room; each pour picks one of 10 spots (grooves x 39/70/89/111/137 from y 2, seam points x 44/52/62/94/104 at y 12; a north door removes x 56–103), never the same spot twice in a row. Live check: max 1 pour per room. Captures /art/trickle-board-v4-spots(-b).png. Awaiting the owner.

2026-10-24: owner: "i would like for multiple poors to still be possible" → back to 1–2 streams per sandy room (`trickleStreams`, by hash) on their own timers, each pour from any of the 10 spots (not its last, not the other stream's). Live 90 s: one overlap, never on one spot. Capture /art/trickle-board-v5-overlap.png. Awaiting the owner.

2026-10-24: owner: "make the poors last longer" → pours 3–5 s (was 1–2 s), gaps unchanged (7–12 s), heap cap 20 grains (was 14). Live: pours measured 3.1–4.8 s.

2026-10-24: owner: "make it so this works in the hallways" → horizontal corridors: one in TRICKLE_SHARE (by `${from}:h`), one stream, from the two full-height grooves where the wall meets the end blocks (corridor x 15 / 32, y 2), landing on its own floor row (corridor y 20; `TrickleSource.floor`). Vertical corridors have only side walls, so no sand. Capture /art/trickle-hallway-v1.png.

2026-10-24: owner: duration "somewhat random between a min and a max" → `TRICKLE.pourMs` [2000, 8000], picked evenly per pour (3–5 s read as one length). Live: 3.5–7.9 s over 15 pours.

2026-10-24: owner: colours "a bit more like the gaps … so it looks like the trickle was a part of it", a bit lighter to stay visible → tones from the wall art's own ramp between the mortar (#2c2016 / #3d2c1e) and the stone (#825c3f): #5b432e #634630 #6d4e35 #77553a (a darker try, #4b3524…#6d4e35, vanished into the groove). In stills it reads as the groove itself; the motion is what shows it. Captures /art/trickle-mortar-room.png, /art/trickle-mortar-hall.png.

2026-10-24: owner: mortar tones "too invisible now. make it lighter" → #8c6444 #966b49 (wall stone + highlight) + #af825a #c19971 (darkest sand tones). Capture /art/trickle-stone-v1.png (room + hallway).

2026-10-24: owner: "alright lets leave it at this" → C sand trickle DONE (rooms + horizontal hallways), dev-only flag removed. Event triggers / in-view-only parked. Next: D scarab, then retire the old wear overlays.

2026-10-25: owner: "lets go with D" → scarab still drafted (PROMPTS row 67, `ambience-scarab-take1.json`, tile_object 16 × 16, 2 takes, $0.12 checked, palette `scarab_palette.png` = white + outline + 10 wall stones + glyph teals). Awaiting the owner's prompt review. Plan: still → walk frames → code moves it along a wall foot now and then.

2026-10-25: scarab still sent (row 67, $0.12): take 1 unusable; take 0 a beetle but facing down with white eyes → scripted fix (eyes dark, rotated 90° lossless, head right). Shown to the owner in a room: /art/scarab-take1-room.png. Awaiting a pick (fixed take 0, or a retake without white in the palette).

2026-10-25: owner: "better when it looks black and have a bit of shades" → retake drafted (row 68, black ramp palette `scarab_palette2.png`, $0.12 checked), awaiting the owner's prompt review.

2026-10-25: black retake sent (row 68, $0.12, balance $2.44): take 1 = black scarab with grey shading (my pick), turned 90° to face right; take 0 messy. Shown to the owner; awaiting the pick. Next: walk frames (priced first).

2026-10-25: owner on take 2: "horrendous, lets try a scarab instead of a beetle" → scarab-shaped retake drafted (row 69, 24 × 24, $0.12 checked), awaiting the owner's prompt review.

2026-10-25: scarab-shaped retake (row 69, $0.12, balance $2.32): neither take is a scarab (tick / stag beetle). Proposed to the owner: a reference image (theirs, or the scarab via rd_pro with a reference, $0.18 a take) instead of more prompt-only tile_object takes; or park D.

2026-10-25: owner gave a photo reference (`art/ref/scarab-owner-reference.png`), "fairly small … scurrying over the floor". RD downscale + palette (row 70, $0.006) = dark blobs, legs lost. Drafted rd_pro__pixelate from the photo (row 71, 16 × 16, $0.18 checked), awaiting the owner's OK.

2026-10-25: owner: "can you try once yourself? i just want to check if the simplicity is sufficient for you" → hand-drawn text map, 13 × 15, the black ramp only (`art/gen/candidates/scarab-hand-v2.pix`, `scripts/pix-render.mjs`). v1 had loose dot legs; v2 joins the legs, toothed front legs, gloss on the shell. Captures /art/scarab-hand-room.png (v1 left, v2 right), /art/scarab-hand-v2-board.png. Awaiting the owner. rd_pro__pixelate (row 71) still unsent.

2026-10-25: owner: "you did a better job than RD :D" → the hand-drawn scarab is the pick. Scurry: `scripts/scarab-frames.mjs` makes 3 frames from `scarab-hand-v2.pix` (rest + the two tripods swapped; loop 0 1 0 2), turned to face right (15 × 13) → `client/public/art/scarab-frames.png`. Live preview https://runecrawl-dev.matsv.me/art/scarab-preview.html: runs along the top wall foot at 45 px/s in 1-px steps, legs 16 fps, runs 0.4–1.6 s, pauses 0.25–0.9 s, turns back 30 %. Awaiting the owner; then wire to the board (rare, rooms without a north door?).

2026-10-25: owner: "not really what i was after … a small scarab scurry from one wall to another quickly to dissapear again after. only in cleared rooms. they dont have to run in a straight line" → `client/src/game/scarab.ts` (pure, tested): a run comes out from under one wall (never a doorway), wanders through 1–3 random floor points on a smooth curve at ~90 px/s and goes under another wall (0.7–1.7 s); the board clips it to the floor so the walls hide both ends; 4-way facing (lossless quarter turns of the hand-drawn head-up frames, 21 × 21) that switches only after a >55° turn — a 45° pose was tried (RD rotate = mush, hand diagonal muddy) and dropped. Board: cleared rooms only (`cleared(r)`), one run per room every 15–40 s, PixiBoard `addScarab` / `scarabTicker`; atlas frames `ambience_scarab_f00…f02` (scripts/scarab-frames.mjs GEN=1). Preview (a run every 1.5 s): /art/scarab-preview.html; board captures /art/scarab-board-v1.png, -b.png. Awaiting the owner.

2026-10-25: owner: "50% smaller and the head needs to look the way its walking … running at the same speed the whole time, it should mimic the movement of a real scarab" → new tiny hand-drawn poses (`art/gen/candidates/scarab-tiny-{n0,n1,d0,d1}.pix`: head up 7 × 8, head up-right 8 × 8, two leg frames each, black head + lighter shell so the front reads) on 9 × 9 cells (`ambience_scarab_{n0,n1,d0,d1}`, scripts/scarab-frames.mjs); 8 headings from quarter turns, switching 30° past the current one; motion in bursts (half-sine speed 40–75 px/s, 260–700 ms) with stops (90–450 ms, legs still), legs step with distance walked; waypoints only sideways of the a→b line (no hairpins). A sibling `claude -p` run of the superseded "70%" message was editing the same files — stopped; its burst model kept. Preview /art/scarab-preview.html, board /art/scarab-board-v2.png. Awaiting the owner.

2026-10-25: owner: "ok yea the scarab fits really well, good job" → D scarab DONE (cleared rooms only, ships in every build). The drafted rd_pro__pixelate take (PROMPTS row 71) was never sent and is dropped. Ambience: A sconces DONE, C sand trickle DONE, D scarab DONE, B sand drifts parked, E jars rejected. Left in this ticket: retire the old 77 half-size wear overlays.

2026-10-25: owner: "continue" → old wear overlays retired: no longer drawn (16d3aff4), then removed — `overlayParts` / `corridorOverlayParts` / `bossWearParts` / wear levels from roomKit.ts, `wearOverlays.json`, `scripts/wear-overlays.mjs`, the 77 manifest entries and 84 `art/gen/overlay_*.png`; room-kit-sheet / room-shot / design-index no longer use them; atlas rebuilt (1676 frames). 708 tests. /preview checked. Ticket DONE.
