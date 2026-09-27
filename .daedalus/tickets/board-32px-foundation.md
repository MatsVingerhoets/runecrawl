---
title: Rebuild board renderer on a 32px tile base with plate layer
status: done
created: 2026-09-27
updated: 2026-09-27
---

Visual foundation for the board (see DECISIONS 2026-09-27, board art). No new art yet: 0x72 tiles upscaled 2× stand in for the 32px set. Blocked by: grid-board-rework (owner verdict).

Acceptance criteria:
- [x] Tile base is 32px native; cell = 5×4 tiles (160×128 — 4×3 could not fit a 2-line label plus a 48px boss) with an art zone and a label band
- [x] A background plate layer is drawn under each labyrinth (flat placeholder plate, themed colour) with a tall boss alcove to the right; win chest spot after the last one
- [x] Labyrinth order/themes: ToA → CoX → ToB (placeholder board reordered; theme id per labyrinth in the view)
- [x] Pixel font on the board (bitmap text), OSRS-style yellow with dark outline for labels
- [x] Three fog states: unknown (dark stone, no label), adjacent-unvisited (dim, doorway + label + ?), visited (full)
- [x] Verified with daedalus-browse shot on desktop and a phone-sized viewport; tests green
