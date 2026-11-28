---
title: Let players claim a drop, kill or CA with a screenshot
status: todo
created: 2026-09-26
updated: 2026-11-28
---

Fallback when Dink missed something (owner 2026-11-28, see DECISIONS). One screenshot per claim, showing that day's event password in the in-game chat. The claim is PENDING: it counts for nothing and the team cannot finish that room's task until an admin accepts it (no counting first and rewinding later). Desktop only, like the rest of the play screen. The admin side is `manual-upload-review`.

Acceptance criteria:
- [ ] Opened from the task plaque (no new text panel): a small modal picks the claim — an item drop for the room's task, a kill, or a Combat Achievement — and one image; today's password is shown in it
- [ ] The image is stored under DAEDALUS_DATA_DIR (never in the repo), size / type checked; image metadata kept in `raw`, never trusted
- [ ] Server writes one pending claim (`drops` source `manual` / status `pending`, or a pending CA claim) + the `uploads` row; nothing counts yet
- [ ] While a claim on the room is pending the hero says so plainly when the team tries to move on; items and everything else still work
- [ ] Tests: pending never counts, never completes a task, never opens a room; one image per claim
- [ ] Checked at 1280 and 1920
