---
title: Bring the clue tasks into the game
status: todo
created: 2026-11-02
updated: 2026-11-02
---

The six approved clue tasks (clueb#1, cluee#1, cluem#1, cluem#2, clueh#1, cluel#c1) are left out of `TASK_POOL` (scripts/task-pool-export.mjs `NOT_IN_GAME`): their logs are simulated as numbered groups ("Easy unique 12"), and Dink reports clue rewards as CLUE notifications, which the webhook ignores.

Acceptance criteria:
- [ ] each tier's collection-log items fetched from the OSRS Wiki (exact names, 1 req/s) into scripts/task-pool-bosses.mjs; the sim rerun and its hours checked against the approved ones
- [ ] the Dink webhook counts a CLUE notification's items like a drop (fixture + route test)
- [ ] the clue tasks are back in the export; the pool test's "no placeholder names" check still passes
