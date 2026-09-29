---
title: Fog of war 3: reveal transition
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-02-continuity. When a cell turns discovered, its fog clears with a short fade and slight outward drift (≈ 300–800 ms, configurable) instead of vanishing; game logic and the room's interactivity are live immediately.

Acceptance criteria:
- [ ] Per-cell reveal tween on the fog mask / layer alpha, duration from `FOG.revealMs`, no gameplay delay (the move / click handlers do not wait on it)
- [ ] Scene C (one room revealing) and F (several rooms in sequence) demo it; no dramatic effect, no frame drops
- [ ] Owner approves the transition
