---
title: Load the task pool into the game (seeded draw, repeats far apart)
status: todo
created: 2026-11-01
updated: 2026-11-01
---

The pool from task-pool-01 (scripts/task-pool-sim.mjs → art/TASK-POOL.md / .csv, owner-approved in the review sheet) replaces the placeholder tasks in the game. Blocked by board-size-15x (the room counts come from the bigger board) and, for multi-boss rooms, multi-room-02.

Acceptance criteria:
- [ ] the approved pool is exported from the sim into the event rules (Monster Room, multi-boss, Crypt and boss-room tasks, exact OSRS Wiki item names, a `monster` per task)
- [ ] a seeded draw at event start: every task once before any repeats (tests)
- [ ] if a board has more Monster Rooms than tasks, a repeat goes as FAR as possible from its first copy: another labyrinth first, else the largest path distance (owner 2026-11-01; test checks the distance)
- [ ] rooms show their task's boss sprite; recount the real Monster Rooms on the finished bigger board and top up the pool if it is short
