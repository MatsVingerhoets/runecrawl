---
title: Replace the hard-to-read UI font
status: todo
created: 2026-10-20
updated: 2026-10-20
---

Owner 2026-10-20: "i really dont like the font of the ui? its so hard to read". The HUD and panels still use Tiny5 (legend, event card, task card, effects, hotbar counts, room labels); only the speech bubble moved to Jersey 10 (2026-10-01, Tiny5 "hard to read as sentences"). Pick the font by comparing candidates in the real play screen, then switch every UI text to it.

Acceptance criteria:
- [ ] A comparison of 3–4 candidate fonts in the real play screen (legend, event card, task card, a modal) at 1280 and 1920; the owner picks one
- [ ] Every UI text on the play screen uses the picked font at sizes that read easily; Tiny5 is left only where the owner keeps it
- [ ] Licence checked (OFL or similar), font files self-hosted under `client/public/fonts/`
- [ ] Typecheck, lint and the full suite pass; captures at 1280 and 1920
