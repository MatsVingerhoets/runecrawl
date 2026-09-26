---
title: Build the core game engine test-first
status: doing
created: 2026-09-26
updated: 2026-09-26
---

Pure engine: board graph of labyrinths with boss gates, team state, movement rules. Placeholder board.

Acceptance criteria:
- [ ] Board = rooms + edges (open / locked door with key type); each labyrinth ends in a boss gate
- [ ] A team moves exactly one adjacent tile, by choice, only after completing its current tile
- [ ] Never through locked doors without the key
- [ ] Soft-lock validator rejects boards where a team can get stuck (tests)
- [ ] Placeholder board passes the validator
