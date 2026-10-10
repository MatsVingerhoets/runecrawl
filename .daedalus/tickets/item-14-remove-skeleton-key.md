---
title: Remove the Skeleton Key from the game
status: done
created: 2026-10-09
updated: 2026-10-10
---

Owner 2026-10-09: the Skeleton Key is no longer needed (a bone key for a special room takes its place, `item-13-bone-key`). Remove it everywhere without breaking teams that still hold one (the owner's dev team has 1).

Acceptance criteria:
- [x] gone from the registry, reward pools and handlers (`shared/src/game/items.ts`, `server/src/game/items/skeleton-key.ts` + `index.ts`); its tests removed or rewritten (`gate-openers.test.ts`, `items.test.ts`, `effects.test.ts`, `hotbarUse.test.ts`)
- [x] stored inventories holding `skeleton-key` still load: the id is dropped (or ignored) without errors, covered by a test
- [x] vault openers become metal key + Lockpick Set: `docs/DUNGEON-SYSTEMS.md` rows / §7 and `room-types-11-sealed-vault` updated
- [x] icon `ui_item_skeleton_key_01` + `itemIcon.ts` entry removed; FEATURES.md item count updated
- [x] lint + tests pass

Done 2026-10-10: registry entry, server handler and icon (public + `art/gen` + `icon-kit.mjs` authoring) removed; `RETIRED_ITEMS['skeleton-key'] = null`, and `normalizeState` now also migrates `pouched`, so held or sealed keys vanish on load (test in `engine.test.ts`). The owner's dev team still has 1 stored in the DB; it is dropped on every load and disappears from the row at the next save. Gate-opener tests rewritten around the metal key + Lockpick Set; the design index was regenerated. Spec row 25 is struck through (numbers kept stable). 457 tests, lint + typecheck green.
