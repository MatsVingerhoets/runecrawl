---
title: Fog of war 2: pixel-art cloud textures + layered drifting clouds
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-01-visibility-v2-veil. Make HIDDEN look like moving tomb mist: 2–3 seamless pixel-art cloud / mist textures (authored from layered noise on the charcoal / dusty-brown tones, or one `rd_tile__single_tile` take ≈ $0.03 after an estimate) as `TilingSprite` layers — back slow + faint, middle medium, front denser — drifting horizontally with slight vertical motion and subtle opacity variation, nearest-neighbour at the kit's pixel scale, masked to the hidden area.

Acceptance criteria:
- [ ] Textures in `art/gen/` + manifest, on-palette, seamless, no white; `content-check` PASS
- [ ] Layer count / speed / drift / opacity / tint from `FOG`; layers move at different speeds; motion visible while stationary, never fast, pulsing or flashing
- [ ] Nothing underneath reads through the stacked layers (hidden cells are still not drawn)
- [ ] Frame time checked across a full 7 × 7 in the dev browser; owner reviews successive screenshots
