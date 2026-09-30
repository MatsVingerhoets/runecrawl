---
title: Board layouts 1: three hand-designed non-square labyrinth shapes
status: todo
created: 2026-09-30
updated: 2026-09-30
---

Owner, 2026-09-30: boards should not be squares (L-shapes etc.); three cool layouts for this event, same for every team, NOT progressing in difficulty (≈ equal room counts). Random layouts maybe later. Proposed shapes (awaiting the owner): L (boss room in the notch), U (boss room cradled between the arms), Ring (boss room in the hole), 48 rooms each on an 8-wide grid.

Acceptance criteria:
- [ ] Owner approves the three shapes (start, boss spot)
- [ ] `GridSpec` takes a cell mask; the maze, loops, doors and teleport placement stay inside it, deterministic per seed (tests over many seeds)
- [ ] Renderer draws only the cells in the mask, the boss room at its spot in the shape; plate / camera fit any shape
- [ ] Verified on the live board with screenshots
