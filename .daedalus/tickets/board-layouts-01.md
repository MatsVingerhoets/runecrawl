---
title: Board layouts 1: square, L and U labyrinth shapes
status: todo
created: 2026-09-30
updated: 2026-09-30
---

Owner, 2026-09-30: boards should not be squares (L-shapes etc.); three cool layouts for this event, same for every team, NOT progressing in difficulty (≈ equal room counts). Random layouts maybe later. Owner 2026-09-30: **L and U approved; the boss room stays OUTSIDE the grid** (not in a notch / hole), so the Ring is dropped; **final (owner, 2026-09-30): labyrinth 1 = a normal square (7 × 7, 49 rooms), 2 = the L, 3 = the U** (≈ 48 rooms each, no difficulty progression). Boss room beside the grid.

```
L (8 × 8, 48)        U (8 × 7, 48)
S ■ ■ ■ · · · ·      S ■ ■ · · ■ ■ ■
■ ■ ■ ■ · · · ·      ■ ■ ■ · · ■ ■ ■
■ ■ ■ ■ · · · ·      ■ ■ ■ · · ■ ■ ■
■ ■ ■ ■ · · · ·      ■ ■ ■ · · ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■      ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■      ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■      ■ ■ ■ ■ ■ ■ ■ ■
■ ■ ■ ■ ■ ■ ■ ■
```

Acceptance criteria:
- [x] Owner approves the three shapes (start, boss spot)
- [ ] `GridSpec` takes a cell mask; the maze, loops, doors and teleport placement stay inside it, deterministic per seed (tests over many seeds)
- [ ] Renderer draws only the cells in the mask, the boss room at its spot in the shape; plate / camera fit any shape
- [ ] Verified on the live board with screenshots
