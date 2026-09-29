---
title: Fog of war 1: four-state visibility model + adjacent veil layer
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md` (v2). Blocked by: fog-of-war-00-visibility-model. Replace ticket 0's two states with VISIBLE / ADJACENT / DISCOVERED / HIDDEN relative to the team's current room (`fogCells(layout, currentRoom)`, pure, tested; known-but-not-adjacent rooms are HIDDEN even though the client has their data), add the **veil** layer (dark tint, configurable opacity ≈ 0.55–0.75, no animation) between contents and the cloud layer, keep the flat cover for HIDDEN until ticket 2, and extend `FOG` with veil opacity / tint and the two transition durations. Scenes A (centre + four veiled neighbours), C (large hidden region), D (corridor from a discovered room into a hidden known room).

Acceptance criteria:
- [ ] `fogCells()` yields the four states (tested: current, its N/E/S/W, visited elsewhere, known-not-adjacent → hidden, empty positions → hidden)
- [ ] Veil layer above contents / below clouds; adjacent rooms show structure faintly, contents not readable; corridors into an adjacent room dimmed at that end
- [ ] Hidden cells fully covered (flat cover for now) incl. the far half of a corridor into a hidden cell; discovered rooms untouched
- [ ] `FOG` config gains veil opacity / tint, hidden→adjacent ms, adjacent→visible ms; nothing hardcoded in the renderer
- [ ] Scenes fog-a / fog-c / fog-d rebuilt for the v2 model; captures reviewed by the owner
