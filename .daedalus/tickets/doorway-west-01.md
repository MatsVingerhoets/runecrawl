---
title: Side gates from the owner's render, top-down — closed = top beam, open = swung leaf (west closed, east open)
status: todo
created: 2026-10-13
updated: 2026-10-14
---

Fresh start after the gates reset (DECISIONS 2026-10-13). The west entrance is redesigned alone first: a permanent, purpose-built sandstone doorway in the existing kit language (jambs, threshold, recessed depth), no gates, no metal, no ornament, no new pixel density. North / south / east wait for the owner's verdict. Spec: `art/ROOM-KIT.md` §Doorways.

Acceptance criteria:
- [x] the current west entrance is identified (parts, offsets) and documented
- [x] the doorway module built from the board's own wall stone by `scripts/board-hd-doorway.mjs` (round 3: `doorway_left_01`, 16 × 80 inside the wall strip — jambs, grooves, sunken socket, sill); the 44-px opening stays fully traversable, no gameplay / connectivity change
- [x] captures at zoom 1 shown to the owner (round 1 `/art/doorway-west-01-compare.png`; round 2 `/art/doorway-west-01-variants.png` + `-zoom3.png`; round 3 `/art/doorway-west-01-v3.png` + `-v3-zoom3.png`)
- [x] lint + tests green, atlas rebuilt
- [x] gate test (owner): a closed iron grille prototype in the round-3 socket — spans, mounts via the grooves, frontal convention; not committed
- [x] round 4: east + west as one system — `doorway_left_01` / `doorway_right_01` (housings with pockets, grooves, sunken opening, sill) + `gate_closed_01` / `gate_open_01` leaves (closed west, open east), captures `/art/doorway-system-01.png` + `-zoom4.png`
- [x] round 5: round 4 removed; a copy of the owner's render — `housing_west_01` / `housing_east_01` plank panels at the thresholds + `gate_leaves_01` closed leaves; captures `/art/doorway-system-02.png`, `-zoom4.png`, `-vs-reference.png`
- [x] round 6: round 5 removed; pieces cut from the render at its drawn-pixel grid (`scripts/gate-from-render.mjs`): `panel_west_01` / `panel_east_01` in the wall line, `gate_north_01` across the west corridor mouth (closed), east open; captures `/art/doorway-system-03.png`, `-zoom4.png`, `-vs-reference.png`
- [x] round 7: top-down states — closed = the gate's lintel beam in the wall line (`gate_top_side_01`), open = the render's swung leaf in the room (`gate_open_west/east_01`); panels retired; captures `/art/doorway-system-04.png`, `-zoom4.png`
- [x] round 8: north / south with the same states (`gate_top_01` beams, `gate_open_south_01` as in the render, `gate_open_north_01` turned); cross preview; captures `/art/doorway-system-05.png`, `-zoom4.png`
- [x] north doorway as one piece (2026-10-14): `wall_top_door_01` = the wall band with pillars, lintel and opening baked in, in place of wall_top_01 + door_top_01 (`scripts/wall-top-door.mjs`); overlay structure retired; captures `/art/wall-top-door-fit.png`, `-zoom4.png`
- [x] north doorway band rebuilt as a text pixel map (2026-10-14, owner: "not drawing blind" — all five measures): `art/maps/wall_top_door_01.pix`, `scripts/pixmap.mjs`, block library, `same:` checks in CI, `/sprite-view.html` 8× grid; captures `/art/wall-top-door-view8.png`, `-fit.png`, `-fit-zoom4.png`
- [x] round 9: north / south closed = the render's gate face-on in the corridor mouth (`gate_north_01` at `GATE_FACE`), as the render shows it; beam retired; captures `/art/doorway-system-06.png`, `-zoom3.png`
- [x] north doorway as two render cuts — `doorway_north_01` (structure) + `door_north_01` (door), fitted to the corridor (80→76 × 72, door 44); sheet `/art/north-door-parts.png`, fit `/art/north-door-fit(-zoom4).png`
- [ ] owner tweaks the north parts / corners → then south, west, east the same way → gameplay wiring

2026-10-13: v1 built (jambs 36 × 18 through the wall thickness, 4 px proud; two-stone threshold, 8 px; 2-px recess shadow); v1's 6-px near-floor threshold read as a stray line at zoom 1 → v3 tones one step below the wall top. Found and fixed on the way: the initial camera could sit on a half pixel (1-px seams along the walls). Waiting for the owner's review before north / south / east.

2026-10-13 (later): round 1 REJECTED by the owner — "reads like a box attached to the wall", too bulky, awkward, interrupts the wall rhythm. Round 2 keeps the module idea but shrinks it into the wall strip (16 × 64): small jamb stones + a thin sill; two candidates, flush (`_01`) and a 3-px recess (`_02`), shown side by side. Waiting for the owner's pick.

2026-10-13 (round 3): round 2 rejected ("not it"; no thin strips / edge tweaks). Round 3 follows the owner's part list: upper + lower jamb stones at the corridor band's height, a distinct sunken socket with grooves between them for a later gate, a sill at the room face, subtle shadow only; still inside the wall strip. Waiting for the verdict.

2026-10-13 (gate test → round 4): the owner paused refinement for a gate test (a 12 × 44 closed grille in the round-3 socket; verdict: it spans and mounts, 16-px wall depth caps the visible gate at 12 px), then sent an RD concept render as inspiration: side housings + barred leaves, east/west as one family, no swinging leaf. Round 4 built: the jamb stones become housings with a pocket each, the east wall gets the mirrored piece, two sliding barred leaves as an overlay — closed shown on the west, open on the east (`/preview?scene=doorway&gates=1`). Wear keep-out now follows the room's real doors. Waiting for the verdict.

2026-10-13 (round 5): round 4 was "nothing like the image" — the attached render had never been opened after a context reset. Round 4 removed on the owner's order; round 5 built as a measured copy of the render (wooden plank housing panels standing in the room at the side thresholds, wood-framed barred leaves closed on the west, east open with the panel alone). Waiting for the verdict.

2026-10-13 (round 6): round 5 still read as "bars in it". Root causes named to the owner: the gate was always confined to the 16-px wall thickness, and I drew from the text instead of the picture. Owner: no downscaling, detailed gates are fine, match the board's pixel-art feel. The render turned out to be at the board's density (6.355 screen px per drawn pixel, room 159 ≈ 160), so round 6 lifts the render's own pixels: panels in the side doorways, the render's north gate standing across the west corridor mouth for the closed state, east open with the panel alone. Waiting for the verdict.

2026-10-13 (round 7): the owner corrected the perspective — from above a closed side door shows only its top part; open shows the leaf swung into the room. Built from the render's own pieces (lintel beam, masked south leaf turned for the sides). Waiting for the verdict; the turned leaf's perspective is flagged.

2026-10-13 (round 8): north and south added on the owner's ask, same rule. Waiting for the verdict on all four; then the gameplay wiring (locked edges → closed, opened → open) and the open-leaf vs content-slot question.

2026-10-13 (round 9): the owner caught round 8 applying the sides' top-part rule to north / south; the render shows the north gate face-on, so that is what north / south closed draw now, at the render's placement. Waiting for the verdict.

2026-10-13 (north parts): the owner rejected the beam-only north state and asked for the render's north door as two separate sprites (structure + door); built, then fitted to the corridor by duplicating the render's own pixels (opening 44, pillars the corridor's full length, outer outlines trimmed). Waiting for the owner's tweaks.

2026-10-13 (slant): the owner finds the door too large — the doorway should be as tall as the wall, slanted forwards. `doorway_north_02` = lintel + opening foreshortened 49 → 24 rows (structure only, as asked); shown without the door. Waiting: is it something?

2026-10-13 (corner piece): owner — the continued wall lost the doorway; make a wall corner piece that marks the doorway, the door goes in later. `doorway_corner_01` built (two dressed quoin stones in the band's footprint), north doorway composed from it + the lintel. Waiting.


2026-10-14: SUPERSEDED. The owner switched to energy barriers (barrier-01…05), so this ticket stops here. Owner: delete it or keep it as history?
