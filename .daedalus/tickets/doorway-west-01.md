---
title: Redesign the west doorway as a built architectural feature
status: doing
created: 2026-10-13
updated: 2026-10-13
---

Fresh start after the gates reset (DECISIONS 2026-10-13). The west entrance is redesigned alone first: a permanent, purpose-built sandstone doorway in the existing kit language (jambs, threshold, recessed depth), no gates, no metal, no ornament, no new pixel density. North / south / east wait for the owner's verdict. Spec: `art/ROOM-KIT.md` §Doorways.

Acceptance criteria:
- [ ] the current west entrance is identified (parts, offsets) and documented
- [ ] one new piece `doorway_left_01` built from the board's own wall stone by `scripts/board-hd-doorway.mjs`; the 44-px passage stays fully traversable, no gameplay / connectivity change
- [ ] before / after capture of the same room at zoom 1 (`/art/doorway-west-01-compare.png`) shown to the owner
- [ ] lint + tests green, atlas rebuilt
- [ ] owner reviews the design before the other sides are touched
