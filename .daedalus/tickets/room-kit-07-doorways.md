---
title: Room kit 7: doorway pieces
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-06-corners. `door_top/bottom/left/right_01` (48px wide openings drawn over the wall strips) so cells connect on N/E/S/W; optional `doorframe_*`. **Corridor update (2026-09-28):** rooms no longer touch — a door piece is always the room end of a corridor (corridor-kit-03 adds the transition pieces over the corridor side), so it must read as an opening onto a 48px passage, never as a shared double wall.

Acceptance criteria:
- [x] Four door pieces in the atlas, opaque, sized per the spec, matching the walls (2026-09-28: floor-through-the-wall between joint lines, built from the approved floor, free)
- [x] An open side reads as a 48px opening in the wall that a corridor can meet; owner approves (2026-09-28: "that is really good, continue")
