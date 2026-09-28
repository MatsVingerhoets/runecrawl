---
title: Room kit 11: 7×7 maze connectivity
status: todo
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-08-single-room-prototype. Derive per-cell `{ north, east, south, west, floorVariant, overlays }` from the board's edges and render wall or door per side automatically; fog states keep working.

Acceptance criteria:
- [ ] Room data built from `view.edges` (tests); unknown/known/visited dimming unchanged
- [ ] Neighbouring open cells connect visually; screenshot of the whole ToA grid approved
