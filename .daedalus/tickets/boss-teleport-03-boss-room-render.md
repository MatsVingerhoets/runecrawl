---
title: Boss teleport 3: draw the standalone boss room on the board
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Blocked by: boss-teleport-00-spec. Replace the flat alcove + corridor in `PixiBoard.tsx` with a standalone boss room (≈ 2 × 2 cells) assembled from room-kit parts (strict kit reference, `art/ROOM-KIT.md`), no corridor to the grid; the boss sprite stands on a scaled contact point; fog rules per the spec.

Acceptance criteria:
- [ ] Boss room built from existing kit parts (no painted room), same palette, reads as the same tomb
- [ ] Not visually connected to the grid; label + "?" until the team has been there
- [ ] Verified with shots on `/` and `/preview`; owner approves
