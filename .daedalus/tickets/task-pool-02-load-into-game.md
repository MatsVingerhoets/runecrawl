---
title: Load the task pool into the game (seeded draw, repeats far apart)
status: done
created: 2026-11-01
updated: 2026-11-02
---

The pool from task-pool-01 (scripts/task-pool-sim.mjs → art/TASK-POOL.md / .csv, owner-approved in the review sheet) replaces the placeholder tasks in the game. Blocked by board-size-15x (the room counts come from the bigger board) and, for multi-boss rooms, multi-room-02.

Acceptance criteria:
- [x] the approved pool is exported from the sim into the event rules (Monster Room, multi-boss, Crypt and boss-room tasks, exact OSRS Wiki item names, a `monster` per task)
- [x] a seeded draw at event start: every task once before any repeats (tests)
- [x] if a board has more Monster Rooms than tasks, a repeat goes as FAR as possible from its first copy: another labyrinth first, else the largest path distance (owner 2026-11-01; test checks the distance)
- [x] multi-boss tasks carry `boss` + `pet` per line (sim `from: boss` → `boss`; pet = the boss's `pet` in task-pool-bosses.mjs) and land as ~50 multi rooms on the bigger board (from multi-room-02; board test)
- [x] no item counts for two bosses of one multi room: a shared drop counts for ONE line (`lineScores`, the line missing the most), so the approved lists stay as they are (test over the exported pool)
- [x] recount the real Monster Rooms on the finished bigger board and top up the pool if it is short — 155 rooms, 156 tasks (no top-up needed)
- [ ] rooms show their task's boss sprite → split into task-pool-04-room-boss-sprites

Notes:
- 2026-11-02: `scripts/task-pool-export.mjs` → `shared/src/game/taskPool.ts` (`TASK_POOL`: monster / crypt / boss). Engine: `distinct`, `sources` ("a unique from N different bosses", one boss per drop), family `pets`, `lineScores` (a shared drop counts once). `gridBoard(…, pool)` draws over the whole board (`drawTasks`, its own seed stream; maze, kinds and specials unchanged); CA bonuses follow the drawn tasks; crypt default = the pool's crypt tasks. Clue tasks left out → task-pool-03.
- The draw is per board (deterministic from the labyrinth seeds), like the rest of the board — not re-rolled per event.
- 2026-11-02: pets checked on the wiki — the Dagannoth Kings had a stand-in pet ("a Dagannoth Kings pet") → their three real pets (`pets` on a task or a line; the export refuses stand-ins); icons for the whole pool fetched (variant file names in `osrsIcon.ts`). Cards: https://runecrawl-dev.matsv.me/art/pool-cards.png. Done; boss sprites → task-pool-04, clue tasks → task-pool-03.
