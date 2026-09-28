---
title: Room kit 9: subtle wear overlays
status: doing
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-08-single-room-prototype. Transparent cut-outs, one at a time (`rd_tile__tile_object`, ~$0.03 each): overlay_wall_crack_01/02, overlay_wall_chip_01, overlay_hiero_fade_01, overlay_corner_rubble_01/02, overlay_broken_pillar_01, overlay_sand_edge_01, overlay_floor_crack_01, overlay_floor_wear_01, overlay_floor_sand_01.

Acceptance criteria:
- [ ] Each overlay ≤ 24×24 authored, same palette/scale, architectural wear only (no props, no clutter); rejected ones go to candidates — 2026-09-28: cracks/chip/fade authored on-palette (`scripts/wear-overlays.mjs`), rubble_01 generated ($0.023); rubble_02, pillar, sand edge, floor wear, floor sand still open
- [ ] Each shown on the board before the next is generated; owner approves the set
