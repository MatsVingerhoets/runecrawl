---
title: Boss teleport 2: board generator places the teleport, no right-edge passage
status: done
created: 2026-09-29
updated: 2026-09-30
---

Blocked by: boss-teleport-01-engine. `server/src/game/boards/grid.ts`: drop the passage from the right-hand exit cell to the boss room; place one teleport room per labyrinth in a random room among the ~25 % farthest from the start by walking distance without locked doors (owner, 2026-09-30; deterministic per seed); locked doors are optional extras — each hides a treasure room or a shortcut toward the portal, and the portal is always reachable without any key; the placeholder board keeps validating.

Acceptance criteria:
- [x] No edge into the boss room except the teleport; the teleport is in the farthest ~25 % by walking distance and reachable without keys; every locked door leads to treasure or a shortcut (tests over many seeds)
- [x] Placeholder board validates; existing game/route tests green
- [x] Dev DB note: running events need a re-seed or state fix (documented in PROGRESS.md)

Done 2026-09-30: `grid.ts` places one teleport room per labyrinth among the farthest `TELEPORT_FAR_SHARE` (25 %) of rooms by walking distance without locked doors (never the start or a chest; ties at the cutoff count), deterministic per seed; the right-edge passage into the boss room is gone — the teleport edge is its only way in. Tests over 60 seeds and all four corners. Dev DB: rooms keep their ids; one task room per labyrinth became the teleport room, so a team standing in it simply sees the portal — no re-seed needed.
