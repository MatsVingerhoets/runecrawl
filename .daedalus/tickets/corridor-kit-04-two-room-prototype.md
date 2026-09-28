---
title: Corridor kit 4: two rooms + corridor assembly prototype
status: todo
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md` Corridors. Blocked by: corridor-kit-03-transitions. Extend the room assembler with `corridorParts(edge)`: for a connected side, door piece → transition → corridor base → transition → door piece, placed in the 48px gap; horizontal and vertical.

Acceptance criteria:
- [ ] Pure function returns the sprite list for a corridor between two cells (both orientations); unit-tested
- [ ] Screenshot: two rooms joined horizontally and two vertically; an unconnected pair shows the empty gap
