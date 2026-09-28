---
title: Room kit 9: subtle wear overlays
status: doing
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-08-single-room-prototype. Transparent cut-outs, one at a time (`rd_tile__tile_object`, ~$0.03 each): overlay_wall_crack_01/02, overlay_wall_chip_01, overlay_hiero_fade_01, overlay_corner_rubble_01/02, overlay_broken_pillar_01, overlay_sand_edge_01, overlay_floor_crack_01, overlay_floor_wear_01, overlay_floor_sand_01.

Owner 2026-09-28: the first set was too limited → a larger modular set of small subtle pieces, 41 in three categories (`wallDamage[]` 21, `floorDamage[]` 10, `cornerDamage[]` 10; `scripts/wear-overlays.mjs`), so a 7×7 grid reuses them without visible repetition.

Acceptance criteria:
- [x] 25–40+ small pieces: 8 wall cracks, 5 chipped edges, 4 block corners, 4 faded carvings, 4 rubble edges, 3 fragments, 6 floor cracks, 4 worn patches, 3 sand strips — all ≤ 16 authored px, on palette; rejected takes in candidates
- [x] Three categories in code, each room picks 0–1 of each (tested: no two decorated rooms of a 7×7 grid identical)
- [ ] Owner approves the set on the board (`/art/kit-wear-x3.png` + `/preview`)
