---
title: Boss teleport 2: board generator places the teleport, no right-edge passage
status: todo
created: 2026-09-29
updated: 2026-09-30
---

Blocked by: boss-teleport-01-engine. `server/src/game/boards/grid.ts`: drop the passage from the right-hand exit cell to the boss room; place one teleport room per labyrinth in the LAST column at a random row (owner, 2026-09-30: along the end of the board, so it can't be found by luck; deterministic per seed); the placeholder board keeps validating.

Acceptance criteria:
- [ ] No edge into the boss room except the teleport; the teleport is always in the last column, its row varies across seeds (tests over many seeds)
- [ ] Placeholder board validates; existing game/route tests green
- [ ] Dev DB note: running events need a re-seed or state fix (documented in PROGRESS.md)
