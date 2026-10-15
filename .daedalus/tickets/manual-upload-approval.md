---
title: Add manual screenshot upload with admin approval
status: todo
created: 2026-09-26
updated: 2026-09-26
---

Fallback when Dink wasn't running. Stored under DAEDALUS_DATA_DIR. The daily event password must be visible in the in-game chat.

Blocked by: drop-tasks-dink

Acceptance criteria:
- [ ] Player uploads an image for the current tile; stored in /data, never in the repo
- [ ] Pending until an admin approves; the team cannot move on before approval
- [ ] Admin sees the image next to that day's password; approve / reject
- [ ] Image metadata shown when present, never trusted
- [ ] Review/approve/reject uploads from the admin panel (moved here from admin-panel)
- [ ] A player can claim a Combat Achievement with a screenshot; approval writes one `ca_completions` row with source `manual` (moved here from ca-03)
