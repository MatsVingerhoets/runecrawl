---
title: Clean up after the layout move
status: done
created: 2026-10-20
updated: 2026-10-21
---

After `layout-01`: remove what the new screen no longer uses. Blocked by: `layout-01-play-screen-shell`.

Acceptance criteria:
- [x] The latest-drops UI (`TeamPanel` drops section, its CSS) removed, and with it the server's `recentDrops`, `TeamDrop` and `rules.dropFeed` (owner 2026-10-21: the task card's drop checklist replaces it; old overrides drop `dropFeed` in `renameLegacyRules`; 'ignored' rows now only for the Forager's Pouch)
- [x] Phone-only CSS (`max-width: 559/459/560px` rules) and the phone slot art (`ui_slot_01_m/_s/_xs`, also out of `scripts/hotbar-kit.mjs`) removed (desktop only, owner 2026-10-20)
- [x] The legend inside PixiBoard removed (and `noLegend`): pages place `TeamLegend` themselves, PixiBoard only reports `onShown`
- [x] Typecheck, lint and the full suite pass (692 tests); play screen unchanged at 1280 (preview + live) and 1920 (preview)
