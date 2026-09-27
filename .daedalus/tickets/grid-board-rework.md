---
title: Rework board into linked 7x7 grid labyrinths
status: done
created: 2026-09-27
updated: 2026-09-27
---

The owner's reference: three grids of task cells side by side, walls/doorways between cells, a boss room hanging off each grid gated by raid rewards, start cell top-left. Replaces the room-and-corridor look. Art stays original (no copying the reference).

Acceptance criteria:
- [x] Engine: labyrinth = N×N grid of task cells with walls; boss room attached; existing move/key/chest/fog rules keep working (tests)
- [x] Tasks support alternatives ("A or B"), any-of sets ("2x Nex uniques") and points ("100p Zilyana") (tests)
- [x] Placeholder board: three 7x7 grids (seeded maze generator `boards/grid.ts`) with dead-end chests, locked shortcuts, raid boss rooms; passes the validator
- [x] Renderer: full grid outline always visible, fogged cells dark, walls/doorways drawn, boss room beside the grid, tokens on cells, tap-to-move
- [x] Owner approves the /preview screenshot before the live board is switched (2026-09-27: grid layout approved; the look itself is redone in board-32px-foundation and the art tickets)
