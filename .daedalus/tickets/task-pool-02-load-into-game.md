---
title: Load the task pool into the game (seeded draw, repeats far apart)
status: todo
created: 2026-11-01
updated: 2026-11-02
---

The pool from task-pool-01 (scripts/task-pool-sim.mjs → art/TASK-POOL.md / .csv, owner-approved in the review sheet) replaces the placeholder tasks in the game. Blocked by board-size-15x (the room counts come from the bigger board) and, for multi-boss rooms, multi-room-02.

Acceptance criteria:
- [ ] the approved pool is exported from the sim into the event rules (Monster Room, multi-boss, Crypt and boss-room tasks, exact OSRS Wiki item names, a `monster` per task)
- [ ] a seeded draw at event start: every task once before any repeats (tests)
- [ ] if a board has more Monster Rooms than tasks, a repeat goes as FAR as possible from its first copy: another labyrinth first, else the largest path distance (owner 2026-11-01; test checks the distance)
- [ ] multi-boss tasks carry `boss` + `pet` per line (sim `from: boss` → `boss`; pet = the boss's `pet` in task-pool-bosses.mjs) and land as ~50 multi rooms on the bigger board (from multi-room-02; board test)
- [ ] no item counts for two bosses of one multi room: progress is per item, so a shared drop (Dragon pickaxe / 2h in the Wilderness trio's `all()` lists) would tick every boss's line — drop shared items from those lists (test over the exported pool)
- [ ] rooms show their task's boss sprite; recount the real Monster Rooms on the finished bigger board and top up the pool if it is short
