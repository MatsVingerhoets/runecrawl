---
title: Content kit 9: room text / label UI styling
status: done
created: 2026-09-28
updated: 2026-09-29
---

Spec: `art/CONTENT-KIT.md` (new "Labels" section). Blocked by: content-kit-01-visual-spec. Labels (Entrance, Chest, Skeletons, Giant rats, Boss, rewards) stay in the UI layer (Pixi BitmapText, Tiny5), never in sprites. Define font, size, colour, outline/shadow, max line length, alignment, placement and spacing from the content sprite. The current OSRS-yellow with black outline is evaluated against muted gold, parchment beige and warm off-white with a dark-brown outline.

Acceptance criteria:
- [x] Label styling documented and applied in `PixiBoard.tsx` / `art.ts` (colour, outline, size, wrap width, spacing to the content slot) — spec §9; `LABEL_STYLES` in art.ts, default parchment `#e8d9b0` on `#2c1f10`
- [x] Labels readable over all floor variants and wear levels at 1× (checked on `/preview`; `/art/labels-compare.png`)
- [x] Multi-line labels wrap consistently and never overlap the content or the walls — wrap 120 px, 2 lines, band y 100–144 below the enemy contact point (96)
- [x] Labels complement the palette without overpowering the sprite; approved by the owner 2026-09-29 ("parchment"; candidates stay switchable with `?label=` in dev)
