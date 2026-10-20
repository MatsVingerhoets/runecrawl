---
title: Replace the hard-to-read UI font
status: todo
created: 2026-10-20
updated: 2026-10-20
---

Owner 2026-10-20: "i really dont like the font of the ui? its so hard to read". The HUD and panels still use Tiny5 (legend, event card, task card, effects, hotbar counts, room labels); only the speech bubble moved to Jersey 10 (2026-10-01, Tiny5 "hard to read as sentences"). Pick the font by comparing candidates in the real play screen, then switch every UI text to it.

Acceptance criteria:
- [x] Font picked: the owner chose Jersey 10 directly (2026-10-20), no comparison needed — it is already the speech bubble's and the modals' face
- [x] Every UI text on the play screen uses the picked font at sizes that read easily; Tiny5 is left only where the owner keeps it
- [x] Licence checked (OFL or similar), font files self-hosted under `client/public/fonts/`
- [ ] Typecheck, lint and the full suite pass; captures at 1280 and 1920

2026-10-20: built. Every `'Tiny5', monospace` in `styles.css` → Jersey 10, and `.game` (header included) reads Jersey 10 instead of the monospace body font. Sizes went up, because Jersey 10 runs smaller than Tiny5: legend 22 / 18 px, event card 22 / 24 / 26 px, task card 26 / 22 px, effects 24 / 22 px, brand 2.2rem, header 1.35rem. Still Tiny5: the board's own Pixi text (labyrinth plate titles, counters). Its size feeds the board geometry (`FONT_SIZE`), so it waits for the owner's call. Checked at 1280 in the mockup and on the live screen; the 1920 box waits for the owner's look.
