---
title: Fog of war 1: pixel-art fog texture + drifting layers
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-00-visibility-model. Author (or generate with Retro Diffusion, `rd_tile__single_tile`, seamless, ~$0.03 after an estimate) a seamless pixel-art tomb-mist texture on the muted charcoal / dark brown tones, and animate two or three tiling layers at different slow speeds with slight opacity change, nearest-neighbour, at the room pixel scale.

Acceptance criteria:
- [ ] Seamless fog texture(s) in `art/gen/` + manifest, on-palette (`content-check`), no white, no smooth high-res smoke
- [ ] 2–3 `TilingSprite` layers drift slowly (configurable speed / strength); fog stays opaque enough that nothing underneath reads
- [ ] Movement is subtle: no pulsing, no flashing, no visual noise (owner reviews a short screen recording or successive screenshots)
- [ ] Renders smoothly across a full 7 × 7 labyrinth (frame time checked in the dev browser)
