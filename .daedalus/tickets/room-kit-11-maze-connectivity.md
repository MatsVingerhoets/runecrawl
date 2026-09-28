---
title: Room kit 11: 7×7 maze connectivity
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: corridor-kit-04-two-room-prototype. **Corridor update (2026-09-28): rooms are connected THROUGH corridors, never by touching.** Layout at the 208px pitch (48px gap on both axes); derive per-cell `{ north, east, south, west, floorVariant, overlays }` from `view.edges`, draw door + corridor (+ its overlay) per connected side and the empty gap otherwise; door-key labels and one-way arrows move onto the corridor; fog: corridor dim = the brighter of its two rooms. Plate, alcove corridor and win chrome follow the new size.

Acceptance criteria:
- [x] Room data built from `view.edges` (tests): `client/src/game/mazeLayout.ts` → per-cell `{ x, y, north, east, south, west, floorVariant, overlays, level, state }` + corridors, 5 tests; unknown/known/visited dimming unchanged (`FOG_DIM`)
- [x] Connected neighbours show a corridor, unconnected ones an empty gap; whole ToA grid screenshot (plus /preview fog) approved — 2026-09-28: live on the 208px pitch, markers in the gap, plate/alcove/win chrome follow the size; owner approved 2026-09-28 "looks good, continue"
