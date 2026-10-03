---
title: HUD row and team panel span the board; bigger slots and board
status: done
created: 2026-10-03
updated: 2026-10-03
---

Owner, 2026-10-03: "I feel like we can make the board and the hotbar bigger. The hotbar must fit the width of the board so it lines up and the 2 cards under it as well. This way we can use the bigger icons inside the hotbar."

Built 2026-10-03: the HUD row (task plaque + hotbar + armed / reward markers) is as wide as the board — the plaque stretches (`flex: 1`), the hotbar slots take the biggest INTEGER scale of the 28-px slot art that leaves ~300 px for the plaque and markers (`hudScale` in `client/src/game/hud.ts`, measured by the `useHudScale` callback-ref hook in `Hud.tsx`, applied as `--hud-slot` / `--hud-icon` on `.hud-row`): on the 72-rem desktop board ×3 = 84-px slots with the 24-px icons at ×3 (72 px); ×2 (56 px) stays the default and the ≤559 / ≤459 px media queries keep ruling phones (48 / 40 px). The stack count scales with the slot. The team panel lost its 46-rem cap and side padding so both cards line up with the board's edges. The board host grew from `min(62vh, 44rem)` to `min(68vh, 52rem)`. Tests: `hudScale` cases in `hud.test.ts` (449 tests green, lint green). Captures `/art/hud-05-desktop.png`, `/art/hud-05-phone.png`.

Acceptance criteria:
- [x] hotbar + plaque + markers span exactly the board's width on desktop, team panel cards align with the board's edges
- [x] slot and icon scales are integers only (crisp pixel art), phones unchanged (9 × 40 px fit a 390-px screen)
- [x] console clean at 1280 and 390 px

2026-10-03 owner: "add one more square to the toolbar, we can make the left box a bit smaller for this to fit" → `HOTBAR_SLOTS` 10, plaque min-width 9rem → 8rem (it is the flexible part of the row); phones get a new 18-px slot art `ui_slot_01_xs` (36 px; 10 × 36 = 360 px on a 390-px screen) with the 32-px icons; `hudScale` defaults to 10 slots (desktop still ×3 = 84 px: 10 × 84 = 840 + plaque ≈ 290). Captures refreshed.
