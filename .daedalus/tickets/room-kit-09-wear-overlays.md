---
title: Room kit 9: subtle wear overlays
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-08-single-room-prototype. Transparent cut-outs, one at a time (`rd_tile__tile_object`, ~$0.03 each): overlay_wall_crack_01/02, overlay_wall_chip_01, overlay_hiero_fade_01, overlay_corner_rubble_01/02, overlay_broken_pillar_01, overlay_sand_edge_01, overlay_floor_crack_01, overlay_floor_wear_01, overlay_floor_sand_01.

Owner 2026-09-28 (two rounds): the first set was too limited → 41 small pieces in three categories; then three wear levels (clean / slightly worn / more weathered), more variation types per zone (top wall, side wall, floor, bottom edge, corner) and a few bigger pieces → **77 pieces, 8 big**, all from `scripts/wear-overlays.mjs`.

Acceptance criteria:
- [x] 25–40+ small pieces, all ≤ 24 authored px, on palette, subtle; rejected takes in candidates (77 pieces: topWall 17, sideWall 17, bottomEdge 7, floor 19, corner 17; 8 big for weathered rooms only)
- [x] Three groupings in code (`wallDamage[]`, `floorDamage[]`, `cornerDamage[]`) over five zones, 0–1 piece per zone; wear level per room (clean 15% / worn 45% / weathered 40%, zones 0 / 2–3 / 4–5, first piece always a solid mark) sets how many zones — tested (no two decorated rooms of a 7×7 grid identical, every piece used)
- [x] Owner approves the set on the board (2026-09-28 "approved, continue", after the levels were tuned to 15/45/40 and the first piece of a room became a solid mark) (`/art/kit-wear-x3.png`: rows clean / worn / worn / weathered + every piece; `/preview`)
