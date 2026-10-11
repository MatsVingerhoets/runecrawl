---
title: Generate the HD floor tile
status: done
created: 2026-10-11
updated: 2026-10-11
---

First part of `art/BOARD-HD.md` §5: a seamless 128×128 sandstone floor at 1×, the quietest layer. Blocked by: board-hd-00-spec.

Acceptance criteria:
- [x] 2 takes estimated, generated, logged in `art/PROMPTS.md` batch 17 (takes e, f; a–d broken by RD tiling)
- [x] each shown in a real ToA room at 1920×950 next to the current floor (`/art/board-hd-01-floor-compare.png`)
- [x] owner's pick (take F) installed untouched (`scale: 1`) as `floor_base_01`
- [x] more variation (owner): 3 more variants with F's palette (`input_palette`) as `floor_base_02…04`; `FLOORS` has 4 entries
- [x] passage floors (owner): door pieces + corridors at 1× with F's floor (`scripts/board-hd-passages.mjs`)
- [x] owner: variants "look great"; passages must line up better → v2: one continuous strip per passage + sill line (`/art/board-hd-01-passages-compare.png`)
- [x] owner: lighter F rooms looked detached → F out of the rotation, four even variants
- [x] owner OKs the even floors + v2 passages ("looks great")
