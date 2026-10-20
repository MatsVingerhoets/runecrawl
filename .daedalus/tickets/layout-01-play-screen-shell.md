---
title: Move the live play screen to the three-column layout
status: done
created: 2026-10-20
updated: 2026-10-20
---

FEATURES #36: the approved mockup (`/preview?scene=layout`, `client/src/game/LayoutScene.tsx`) becomes the real play screen in `client/src/App.tsx`. Placeholder event facts stay until `layout-02`; slain lines and medals come with `layout-03`.

Acceptance criteria:
- [x] Legend left (placed by the page via PixiBoard `onShown`), board middle, event card + task card / markers / reward bag + active effects right, hotbar across the full width at the bottom
- [x] Latest-drops card gone from the play screen; Rules in the header navigation opens the rules scroll
- [x] Modals, toasts, speech bubble, select mode and the admin text panel work as before
- [x] Typecheck, lint and the full vitest suite pass; checked at 1280 and 1920 × 950 (`scripts/cdp-cap.mjs`, `DSF=0.67`)

2026-10-20: built in `client/src/App.tsx` (`.play3-grid`). The event card shows the real event name, end date and team count; the rank stays "—" until `layout-02`. The header is one line: the admin toggles (reveal board, free move, text panel) and Dungeon master moved into an **Admin** menu, and Admin / Rules / Setup / Log out share one style. Typecheck, lint and 681 tests green; checked logged in at 1280 (`scripts/cdp-cap.mjs` via `/api/dev/login-as`). The 1920 capture of the live screen times out in the headless browser (the mockup's layout was captured at 1920 earlier), so the last box waits for the owner's look on their own screen.

2026-10-20: owner "this looks good now" after the legend round (Jersey 10, names shrink to fit, own name underlined, hover card with members and rooms completed). The 1920 check was the owner's own screen. Done.
