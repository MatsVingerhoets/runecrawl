---
title: Board layouts 1: labyrinth shapes (now three rectangles)
status: done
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
- [x] `GridSpec` takes a cell mask; the maze, loops, doors and teleport placement stay inside it, deterministic per seed (tests over many seeds)
- [x] Renderer draws only the cells in the mask, the boss room at its spot in the shape; plate / camera fit any shape
- [x] Verified on the live board with screenshots

Done 2026-09-30: `LabyrinthGrid.mask` + `inShape()` (shared), validator checks cells lie on the shape; `GridSpec.mask` in `grid.ts` (maze, loops, doors inside the shape; throws when the start / boss exit is outside it or the shape falls apart; no mask = unchanged rectangle); placeholder labyrinth 2 = L, 3 = U (labyrinth 1 unchanged). Client: `mazeLayout(..., inShape)` makes no cells outside the shape, `fogField` keeps those positions clear. Dev: with "reveal board" on, the live board shows all three labyrinths. Capture `/art/board-layouts-01.png`. Tests `grid.test.ts` + fog shaped test.

Changed 2026-09-30 after seeing the L / U on the board (owner: "squares and rectangles are a better fit"): labyrinth 1 = 7×7, 2 = 6×8 (tall), 3 = 10×5 (a long gallery); ≈ 48 rooms each. Mask support stays in the code (unused, generic). Capture `/art/board-layouts-02.png`.
Corners 2026-09-30 (owner: "change the start position to any corner for some differentiation"): `GridSpec.start` (default top-left); labyrinth 1 starts top-left, 2 bottom-left, 3 top-right. Capture `/art/board-layouts-03.png`.
