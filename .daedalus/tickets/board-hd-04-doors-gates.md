---
title: Rebuild door pieces, corridors and gates in HD
status: doing
created: 2026-10-11
updated: 2026-10-11
---

Doors and corridors cut from the approved floor (no pixel changed); gates (closed / open) generated with the walls as reference. Blocked by: board-hd-03-walls-corners.

Acceptance criteria:
- [x] doorways and corridors seamless with the new floor (board-hd-01 passages v2)
- [ ] gates read as locked / open at board zoom; owner approved

2026-10-11 owner: "continue with the bars" → doors + corridors were already cut from the floor (board-hd-01 passages v2); this ticket is now the HD gates: sandstone frame + bronze bars, closed and open, generated with the wall stone as reference.

2026-10-11 gates: takes a/b (band palette) came out with teal bars + a gold lintel → rejected unseen; takes c/d (stone + bronze palette only): stone lintel + jambs matching the wall, five bronze bars, no crossbars. c installed through `scripts/board-hd-gates.mjs` (every gate piece = untouched crop of c; sides stacked from a two-bar column so they stay barred blocks; open = frame rows only). Manifest gates now `scale: 1`; legacy `scripts/gate-kit.mjs` pieces replaced. Waiting for the owner's verdict in the content scene (closed pair left, raised pair right).

2026-10-11 owner gate brief (east/west gates read as stone trim, bronze too close to the stone, no mechanical weight): root cause = the side gate lived inside the 16-px wall top as a crop of the north gate's bar column. v2: a dedicated RD take per orientation and state (8 takes, $2.88 incl. two retakes), left/right 32×64 and bottom 64×32 spilling 8 px over the wall edges (`GATE_SPILL` in roomKit, test updated), palette v3 (stone + outline + bright bronze + verdigris), `scripts/board-hd-gates.mjs` now only installs the picks and makes the open takes' white opening transparent. New `/preview?scene=gates` shows all eight pieces in one room. Waiting for the owner's verdict.

2026-10-11 owner: RD gates v2 "atrocious, does not fit the aesthetic … try something yourself". v3 = hand-authored `scripts/gate-kit-hd.mjs` (1×, six tones from the board's value range, the wall is the frame, one bronze panel per doorway: rail, thick bars with a lit edge over a passage shadow, braces with rivets, sill, 1-px outline into the jambs; open = rail + bar tips + sill). Footprints kept (64×24, 64×32, 32×64, `GATE_SPILL`). Shown in `/preview?scene=gates`; waiting for the owner's verdict.

2026-10-11 owner on v3: still out of place, the spill past the passage "carelessly drawn" → research round (Raou TDRPG = our projection: gates cut INTO the wall, the wall's jamb stones are the frame, dark reveal, bars recessed, nothing past the wall footprint; Zelda-like / Isaac: rotated arch inside the wall thickness). Owner: "this looks like a good direction". v4 built: `GATE_SPILL` removed (footprints 64×24 / 64×16 / 16×64 again), `scripts/gate-kit-hd.mjs` draws only over the door piece — reveal under the jamb stones, 3-px bars in the passage shadow, braces with rivets, wear (broken bar end, rust streak, chipped reveal); open = reveal + bar tips. West closed gate is the piece to judge first (`/art/board-hd-04-gates-v4-west.png`), all eight shown in `/preview?scene=gates`.

2026-10-11 owner on v4: "a bit better but still looks bad, make the spaces between the bars transparent" → v5: no gap fill, no side reveal columns; only the bars, the braces and a 1–2 px recess shadow under the jamb stones remain, the passage floor shows between the bars (`/art/board-hd-04-gates-v5-west.png`, `-zoom.png`, `-scene.png`). Waiting for the verdict.

2026-10-11 owner on v5: "why is one of the bars not going to the bottom?" → the broken-bar wear read as an error; removed, every bar runs the full height (rust streak + chipped reveal stay). Captures refreshed in place (`-v5-*`).

2026-10-11 owner: "remove the bronze key as well, it's just in the way and has no purpose here" → the door key sprite and the "<key> key" / "open" labels are gone from the board (PixiBoard edge markers); the gate shows locked / raised itself, the blocked-move frame + hero line still tell which key is needed.

2026-10-11 owner, second gate brief ("Rework Bronze Gate Sprites"): the hand kit still read as thin overlays; wanted heavy, housed gates with a frame / recess / channel in every opening, brackets + rivets, dark outlines, brighter bronze highlights, more depth on the top gate, sides anchored in the wall thickness, the bottom gate the most important fix (read as floor trim) — generated per orientation with RD, judged at native scale. **v6 built and INSTALLED:** seven RD rows ($2.52, balance $2.61; prompts + verdicts in `art/PROMPTS.md` batch 17), `reference_images` = the wall stone (housing cut from the board's own stone), palette v3 (+ white for open takes), sizes = the footprints at 1× (64×24 / 64×16 / 16×64, nothing past the wall). Picks in `scripts/board-hd-gates.mjs` `PICKED`: top ← `hd_gate6_n_d`, bottom ← `s_a`, sides ← `ew_a`, open ← `n_open_a` / `s_open_a` / `ew_open_a` (white → transparent is the only edit). At native scale every closed gate reads as a barrier, the bottom gate shows lintel + jambs + thick bars, the sides are bronze-framed barred slots, one family. Sheets `/art/board-hd-04-gates-v6-sheet.png`, `-zoom.png`, `-native.png`, `-1280.png`. Hand kit `scripts/gate-kit-hd.mjs` kept as the fallback. Waiting for the owner's verdict; open point: the bronze is now the brightest thing in a room (as briefed) — a darker bronze palette row + retake if too loud.
