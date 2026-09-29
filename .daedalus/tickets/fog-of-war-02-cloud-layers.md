---
title: Fog of war 2: pixel-art cloud textures + layered drifting clouds
status: done
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-01-visibility-v2-veil. Make HIDDEN look like moving tomb mist: 2–3 seamless pixel-art cloud / mist textures (authored from layered noise on the charcoal / dusty-brown tones, or one `rd_tile__single_tile` take ≈ $0.03 after an estimate) as `TilingSprite` layers — back slow + faint, middle medium, front denser — drifting horizontally with slight vertical motion and subtle opacity variation, nearest-neighbour at the kit's pixel scale, masked to the hidden area.

Acceptance criteria:
- [x] Textures authored (`scripts/fog-kit.mjs`) in `art/gen/` (record) + `client/public/fog/` (×2, loaded by `loadArt()` as repeat / nearest textures — not atlas frames, since TilingSprites want whole textures), on-palette, seamless by construction, no white; palette / warm / saturation checks PASS (mean-lum is a sprite rule)
- [x] Layer count / speed / drift / opacity / tint from `FOG`; layers drift at 0.5× / 1× / 1.7× with a slow vertical roll and a ±6 % alpha swell; motion visible while stationary (two captures 2 s apart differ), never fast, pulsing or flashing
- [x] Nothing underneath reads through the stacked layers (an opaque charcoal base sits under the mist; hidden cells are still not drawn)
- [x] Frame rate 61 fps on the full 7 × 7 hidden region in the dev browser (three masked tiling layers per labyrinth); owner reviews `/preview?scene=fog-c` live and the captures `/art/fog-clouds-t0.png` / `-t2.png` (2 s apart) / `-x2.png`

2026-09-29 — superseded (owner: "not cloud-like enough" — a dark layer with per-room squares). The tiling textures, `scripts/fog-kit.mjs` and `client/public/fog/` are retired; the mist is now one noise-driven mass (`fogMist.ts`, ticket 3). Closed as the step that led there, not as approved.
