---
title: Move the live play screen to the three-column layout
status: todo
created: 2026-10-20
updated: 2026-10-20
---

FEATURES #36: the approved mockup (`/preview?scene=layout`, `client/src/game/LayoutScene.tsx`) becomes the real play screen in `client/src/App.tsx`. Placeholder event facts stay until `layout-02`; slain lines and medals come with `layout-03`.

Acceptance criteria:
- [ ] Legend left (placed by the page via PixiBoard `onShown`), board middle, event card + task card / markers / reward bag + active effects right, hotbar across the full width at the bottom
- [ ] Latest-drops card gone from the play screen; Rules in the header navigation opens the rules scroll
- [ ] Modals, toasts, speech bubble, select mode and the admin text panel work as before
- [ ] Typecheck, lint and the full vitest suite pass; checked at 1280 and 1920 × 950 (`scripts/cdp-cap.mjs`, `DSF=0.67`)
