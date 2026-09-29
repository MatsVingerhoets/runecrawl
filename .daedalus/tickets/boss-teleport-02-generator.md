---
title: Boss teleport 2: board generator places the teleport, no right-edge passage
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Blocked by: boss-teleport-01-engine. `server/src/game/boards/grid.ts`: drop the passage from the right-hand exit cell to the boss room; place one teleport room per labyrinth by the spec's rules (deterministic per seed); the placeholder board keeps validating.

Acceptance criteria:
- [ ] No edge into the boss room except the teleport; the teleport obeys the placement rules (tests over many seeds)
- [ ] Placeholder board validates; existing game/route tests green
- [ ] Dev DB note: running events need a re-seed or state fix (documented in PROGRESS.md)
