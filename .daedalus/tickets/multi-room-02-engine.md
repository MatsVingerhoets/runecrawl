---
title: Add the multi-boss room kind to the game
status: todo
created: 2026-10-31
updated: 2026-10-31
---

A Monster Room variant whose task has a goal per boss (all required). The task card shows a section per boss; a boss's pet clears only that boss's goal (today `DropTask.pet` clears the whole task). The generator places about 50 of them on the 1.5× board.

Blocked by: board-size-15x, multi-room-01

Acceptance criteria:
- [ ] Room kind `multi` with a per-boss task (shared types, engine, parse, route tests)
- [ ] A pet clears only its own boss's goal (engine test)
- [ ] Generator places ~50 multi rooms on the bigger board from the multi task pool (board test)
- [ ] Task card shows one section per boss (checked at 1280 and 1920×950)
