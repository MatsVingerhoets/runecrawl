---
title: Draw the item modal panel frame
status: done
created: 2026-10-01
updated: 2026-10-01
---

Part 1 of the modal art (`art/ITEM-MODAL.md` §3): the resizable parchment / light-stone panel with cracks and wear, iron corner brackets with rivets, brass edge accents and the small red gem crest — authored in a kit script (like `scripts/hotbar-kit.mjs`), 9-slice so one frame fits every item. One part at a time, approved in a real room before the next (owner rule).

Acceptance criteria:
- [x] Frame pieces authored by script (no credits), 2 screen px per art px; every pixel is from the agreed UI-neutral rows (`modalFrame.test.ts` — `content-check.mjs` checks board sprites and its luminance cap does not apply to UI chrome, §3b)
- [x] No dungeon-specific motif (no hieroglyphs, ankhs, scarabs, biome details)
- [x] Shown centered over a dimmed real room on `/preview?scene=item-modal`, desktop + 390 px phone; owner approves

**Progress 2026-10-01:** stone border + iron corner plates approved (owner: "oh i like that approach"; `scripts/modal-kit.mjs` → `ui_modal_frame_01`, capture `/art/modal-frame-01.png`). Gem crest drawn for review (`ui_modal_crest_01`, 27 × 14, 4 px above the top edge; capture `/art/modal-frame-02.png`). Crest approved (owner: "yea continue it looks good"). Worn page drawn for review: `ui_modal_page_01` (224 × 320, one image, never tiled — a 48-px tile read as wallpaper) + an irregular aged band inside the border; capture `/art/modal-frame-03.png` — approved (owner: "this is perfect"). Brass accents drawn for review: `ui_modal_stud_01` (two per side, 30 % / 72 %) + `ui_modal_diamond_01` (bottom centre); capture `/art/modal-frame-04.png`. Accents approved (owner: "thats good continue"). Live: the frame is generated at the modal's real size (`client/src/game/modalFrame.ts`, painted by `ModalFrame.tsx` into a canvas at ×2; no 9-slice, so nothing stretches or repeats); `scripts/modal-kit.mjs` imports the same module (captures byte-identical). `/preview?scene=item-modal` (`h=<px>` content height); captures `/art/modal-live-desktop.png`, `/art/modal-live-phone.png`; no console errors. Owner approved the live view ("that looks ok").
