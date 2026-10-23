---
title: Redo room rubble and wear in HD
status: todo
created: 2026-10-11
updated: 2026-10-17
---

Owner 2026-10-17: the rubble in the rooms needs to be redone as part of the Board HD redesign (detailed RD artwork, like the floor and items). The 77 half-size wear overlays clash with the 1× art: replace them with a small generated set (`art/BOARD-HD.md` §5 row 5).

Acceptance criteria:
- [ ] new rubble / wear set generated, each mark approved in a real room
- [ ] old half-size overlays no longer drawn

2026-10-23: owner: "the rubble and the cracks in the rooms should be updated" (next after the HD chest + mimic). Today: https://runecrawl-dev.matsv.me/art/wear-today.png — 77 half-size overlays, the floor rubble reads as a blurry blob. Proposed plan (awaiting the owner): replace them with a few RD pieces made like the chest (rd_tile__tile_object, small, own palette), one at a time, each approved in a real room: 1) floor rubble pile, 2) floor crack, 3) wall crack / chip, 4) corner rubble; the wear-level rules (zones, never mid-floor, sparse) stay. Piece 1 prompt drafted: `art/gen/candidates/wear-rubble-take1.json` (24 × 16, 2 takes, $0.12).

2026-10-23: owner OK'd the plan. Piece 1 take 1 (PROMPTS row 60): too pale; retake with the wall-stone palette drafted.
