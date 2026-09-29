---
title: Fog of war 2: continuous fog across cells and corridors
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-01-fog-texture. Make the fog one continuous area: soften / overlap cell boundaries with a mask built from the fogged cells (rounded, feathered in pixel steps, extended over the gaps and corridor stubs) so adjacent unexplored cells merge and hidden room shapes are not readable from the fog edge; corridors from a discovered room into fog end inside the fog.

Acceptance criteria:
- [ ] Mask from `fogCells()` covers cells + the gaps between fogged cells + half of a gap toward a discovered cell; edges stepped in pixel-art terms, never smooth-blurred
- [ ] Scenes D and E: no corridor fragment pokes into fog; the large unexplored region reads as one fog, not a tile grid
- [ ] Owner approves the fog edge look at 1× and 2×
