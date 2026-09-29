---
title: Fog of war 4: hidden → adjacent and adjacent → visible transitions
status: done
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-03-continuous-mass. Animate state changes on a move: clouds drift / fade away over a room that becomes adjacent (300–700 ms, the veil stays underneath), the veil fades out over a room that becomes current (200–500 ms), clouds fade in over a room that leaves the adjacent ring; durations from `FOG`; game logic and interactivity never wait for the visuals. Scenes B (move one east) and E (both transitions).

Acceptance criteria:
- [x] Per-cell transition tweens on the veil / cloud mask with `FOG.hiddenToAdjacentMs` and `FOG.adjacentToVisibleMs`; the move handler and view update are not delayed
- [x] Scene B: east room clear, its new neighbours clouds → veil, previous states correct; scene E: both transitions smooth
- [x] No dramatic effects, no frame drops; owner approves (2026-09-29, together with ticket 3)

2026-09-29 — implemented together with ticket 3 (awaiting the owner's verdict on both, so this stays todo): the mist morphs from the shape on screen to the new field over `FOG.hiddenToAdjacentMs` (650 ms) with per-pixel timing (clearing: the far side of a revealed room first, the edge sweeps back into the mass; closing: the mass rolls forward from its old edge), redrawn at 20 fps while it runs; the veil over the room just entered fades over `FOG.adjacentToVisibleMs`; a room that drops out of the adjacent ring stays drawn, fading, while the mist closes over it. Redraws mid-transition continue from what is on screen. Captures `/art/fog-retreat.png` (0 / 25 / 50 / 75 / 100 %); live `/preview?scene=fog-b` (one step every 3 s).
