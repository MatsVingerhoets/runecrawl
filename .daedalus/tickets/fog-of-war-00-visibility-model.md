---
title: Fog of war 0: visibility model + fog layer scaffold
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Give every cell a visibility state from game data (UNDISCOVERED / DISCOVERED, with room for a third state) as `{ x, y, discovered }` per labyrinth derived from `mazeLayout()`, and add the dedicated fog layer to the renderer above content and below UI with its configuration in `client/src/game/fog.ts` (opacity, speed, tint, reveal duration, drift strength, layer count). No fog art yet: a flat opaque cover proves the model, the layer order and that nothing leaks.

Acceptance criteria:
- [ ] Pure `fogCells(layout)` (tested) lists which cells need cover; corridors into undiscovered cells are not drawn / are covered
- [ ] Fog layer sits above rooms + contents and below tokens / frames / chrome; room sprites untouched
- [ ] Undiscovered cells fully covered (silhouette rendering of unknown rooms removed); discovered and known cells uncovered
- [ ] `FOG` config object in `fog.ts` is the only place fog parameters live
- [ ] Demo scenes A, B, D, E exist under `/preview?scene=fog-a` … and screenshots are reviewed
