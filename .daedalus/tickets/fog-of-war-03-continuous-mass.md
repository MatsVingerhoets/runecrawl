---
title: Fog of war 3: one continuous fog mass across hidden cells
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-02-cloud-layers. Mask the cloud layers with an irregular, pixel-stepped shape built from the hidden cells + the gaps between them (+ the far half of gaps toward visible / adjacent / discovered cells) so adjacent hidden cells merge, corridors vanish into the clouds and hidden room shapes are not readable from the fog edge; the front cloud layer overlaps the mask edge with soft irregular cloud shapes.

Acceptance criteria:
- [ ] Mask from `fogCells()`; stepped edges (no smooth blur), no square per-room blocks visible
- [ ] Scenes C and D: continuous mass across the region; corridor into a hidden room disappears naturally
- [ ] Owner approves the fog edge at 1× and 2×
