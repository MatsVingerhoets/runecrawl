---
title: Build the core game engine test-first
status: done
created: 2026-09-26
updated: 2026-09-26
---

Pure engine: board graph of labyrinths with boss gates, team state, movement rules. Placeholder board.

Done: engine + validator in `shared/src/game/` (`initialState`, `availableMoves`, `move`, `applyDrop`, `useKey`, `openChest`, `validateBoard`), placeholder board in `server/src/game/boards/placeholder.ts` (server-only: chest contents are hidden info).

Acceptance criteria:
- [x] Board = rooms + edges (open / locked door with key type); each labyrinth ends in a boss gate
- [x] A team moves exactly one adjacent tile, by choice, only after completing its current tile
- [x] Never through locked doors without the key
- [x] Soft-lock validator rejects boards where a team can get stuck (tests)
- [x] Placeholder board passes the validator
