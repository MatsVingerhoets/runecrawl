---
title: Corridor kit 5: corridor wear overlays
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md` Corridors. Blocked by: room-kit-09-wear-overlays. Three transparent cut-outs, one at a time (~$0.03 each, kit palette): `overlay_corridor_crack_01` (wall band), `overlay_corridor_rubble_01` (wall foot), `overlay_corridor_sand_01` (along a wall edge). ≤ 12×12 authored, subtle, never on the floor centre line.

2026-09-28: with the 77-piece room set, no dedicated corridor pieces are needed — `corridorOverlayParts()` reuses the small pieces that fit the corridor bands / floor edge.

Acceptance criteria:
- [x] Corridor wear in the atlas: the reusable subset (`corridorWearFor()`, ≥ 8 pieces per direction), tested
- [x] They read as architectural wear, the corridor stays readable and passable; owner approves (2026-09-28) (`/art/kit-corridors-x3.png`, `/preview`)
