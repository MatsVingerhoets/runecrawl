---
title: Fog of war 1: four-state visibility model + adjacent veil layer
status: done
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md` (v2). Blocked by: fog-of-war-00-visibility-model. Replace ticket 0's two states with VISIBLE / ADJACENT / DISCOVERED / HIDDEN relative to the team's current room (`fogCells(layout, currentRoom)`, pure, tested; known-but-not-adjacent rooms are HIDDEN even though the client has their data), add the **veil** layer (dark tint, configurable opacity ≈ 0.55–0.75, no animation) between contents and the cloud layer, keep the flat cover for HIDDEN until ticket 2, and extend `FOG` with veil opacity / tint and the two transition durations. Scenes A (centre + four veiled neighbours), C (large hidden region), D (corridor from a discovered room into a hidden known room).

Acceptance criteria:
- [x] `fogCells(layout, currentRoom)` yields the four states (tested: current, its unvisited N/E/S/W, visited elsewhere → discovered, known-not-adjacent → hidden, empty positions → hidden, current room in another labyrinth → nothing adjacent)
- [x] Veil layer (`veil` Graphics) above contents / below clouds; adjacent rooms drawn plain under a 0.65 charcoal veil (structure faint, contents dim); corridors drawn plain and dimmed at the adjacent end by the veil's half-gap margin
- [x] Hidden cells fully covered (flat cover for now) incl. the far half of a corridor into a hidden cell (tested with a known room off a discovered path); discovered rooms untouched
- [x] `FOG` config: cloudOpacity / cloudTint / cloudSpeed / cloudDrift / cloudLayers / veilOpacity / veilTint / hiddenToAdjacentMs / adjacentToVisibleMs; nothing hardcoded in the renderer (the old per-state dimming is gone)
- [x] Scenes fog-a / fog-c / fog-d rebuilt for the v2 model (`/preview?scene=fog-a|c|d`); captures `/art/fog-scene-{a,c,d}.png` + `/art/fog-scene-a-x1.png`; reviewed by the owner

2026-09-29 — closed: the scenes were reviewed with the v3 mist (tickets 3 + 4, owner-approved); the veil-label question moves to fog-of-war-05.
