---
title: Content kit 9: room text / label UI styling
status: todo
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/CONTENT-KIT.md` (new "Labels" section). Blocked by: content-kit-01-visual-spec. Labels (Entrance, Chest, Skeletons, Giant rats, Boss, rewards) stay in the UI layer (Pixi BitmapText, Tiny5), never in sprites. Define font, size, colour, outline/shadow, max line length, alignment, placement and spacing from the content sprite. The current OSRS-yellow with black outline is evaluated against muted gold, parchment beige and warm off-white with a dark-brown outline.

Acceptance criteria:
- [ ] Label styling documented and applied in `PixiBoard.tsx` / `art.ts` (colour, outline, size, wrap width, spacing to the content slot)
- [ ] Labels readable over all floor variants and wear levels at 1× (checked on `/preview`)
- [ ] Multi-line labels wrap consistently and never overlap the content or the walls
- [ ] Labels complement the palette without overpowering the sprite; approved by the owner
