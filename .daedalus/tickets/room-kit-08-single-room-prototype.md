---
title: Room kit 8: single-room assembly prototype
status: doing
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-07-doorways. A `roomKit` assembler in `client/src/game/` that builds one cell from floor + 4 walls + 4 corners + optional doors, as separate layers; no baked full-room image. **Corridor update:** the assembler places the room at a 208px grid pitch (160 room + 48 gap, `art/ROOM-KIT.md` Corridors); corridors themselves are corridor-kit-04.

Acceptance criteria:
- [x] Pure function returns the sprite list for a room `{ north, east, south, west, floorVariant }`; unit-tested (2026-09-28: `client/src/game/roomKit.ts`, 6 tests; the renderer builds every cell through it)
- [x] Doors switch on/off per side; verified with a screenshot of one cell in each door combination (`npx tsx scripts/room-kit-sheet.ts` → `/art/kit-room-combos-x3.png`)
