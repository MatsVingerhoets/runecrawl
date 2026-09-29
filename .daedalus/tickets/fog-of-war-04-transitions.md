---
title: Fog of war 4: hidden → adjacent and adjacent → visible transitions
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-03-continuous-mass. Animate state changes on a move: clouds drift / fade away over a room that becomes adjacent (300–700 ms, the veil stays underneath), the veil fades out over a room that becomes current (200–500 ms), clouds fade in over a room that leaves the adjacent ring; durations from `FOG`; game logic and interactivity never wait for the visuals. Scenes B (move one east) and E (both transitions).

Acceptance criteria:
- [ ] Per-cell transition tweens on the veil / cloud mask with `FOG.hiddenToAdjacentMs` and `FOG.adjacentToVisibleMs`; the move handler and view update are not delayed
- [ ] Scene B: east room clear, its new neighbours clouds → veil, previous states correct; scene E: both transitions smooth
- [ ] No dramatic effects, no frame drops; owner approves
