---
title: Redesign the west doorway as a built architectural feature
status: doing
created: 2026-10-13
updated: 2026-10-13
---

Fresh start after the gates reset (DECISIONS 2026-10-13). The west entrance is redesigned alone first: a permanent, purpose-built sandstone doorway in the existing kit language (jambs, threshold, recessed depth), no gates, no metal, no ornament, no new pixel density. North / south / east wait for the owner's verdict. Spec: `art/ROOM-KIT.md` §Doorways.

Acceptance criteria:
- [x] the current west entrance is identified (parts, offsets) and documented
- [x] one new piece `doorway_left_01` built from the board's own wall stone by `scripts/board-hd-doorway.mjs`; the 44-px passage stays fully traversable, no gameplay / connectivity change
- [x] before / after capture of the same room at zoom 1 (`/art/doorway-west-01-compare.png`) shown to the owner
- [x] lint + tests green, atlas rebuilt
- [ ] owner reviews the design before the other sides are touched

2026-10-13: v1 built (jambs 36 × 18 through the wall thickness, 4 px proud; two-stone threshold, 8 px; 2-px recess shadow); v1's 6-px near-floor threshold read as a stray line at zoom 1 → v3 tones one step below the wall top. Found and fixed on the way: the initial camera could sit on a half pixel (1-px seams along the walls). Waiting for the owner's review before north / south / east.
