---
title: Fog of war 0: visibility model + fog layer scaffold
status: done
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Give every cell a visibility state from game data (UNDISCOVERED / DISCOVERED, with room for a third state) as `{ x, y, discovered }` per labyrinth derived from `mazeLayout()`, and add the dedicated fog layer to the renderer above content and below UI with its configuration in `client/src/game/fog.ts` (opacity, speed, tint, reveal duration, drift strength, layer count). No fog art yet: a flat opaque cover proves the model, the layer order and that nothing leaks.

Acceptance criteria:
- [x] Pure `fogCells(layout)` (tested) lists which cells need cover; `fogRects()` covers each undiscovered cell + half the gap around it (adjacent covers merge seamlessly, tested); corridors into undiscovered cells cannot exist (the server sends an edge only between visible rooms) and the corridor loop draws only known ends
- [x] Fog layer (`fog` Graphics) sits above rooms + contents and below frames / tokens / chrome; room sprites untouched
- [x] Undiscovered cells fully covered (silhouette rendering of unknown rooms removed — nothing is drawn under the fog); discovered and known cells uncovered
- [x] `FOG` config object in `client/src/game/fog.ts` is the only place fog parameters live (opacity, tint, speed, drift, layers, revealMs)
- [x] Demo scenes A, B, D, E exist under `/preview?scene=fog-a` … (`fogSceneView()`); captures `/art/fog-scene-{a,b,d,e}.png` — superseded the same day by the v2 brief (four states relative to the current room, veil + clouds): fog-of-war-01 rebuilds the model and scenes on this scaffold
