---
title: Remove the Skeleton Key from the game
status: todo
created: 2026-10-09
updated: 2026-10-09
---

Owner 2026-10-09: the Skeleton Key is no longer needed (a bone key for a special room takes its place, `item-13-bone-key`). Remove it everywhere without breaking teams that still hold one (the owner's dev team has 1).

Acceptance criteria:
- [ ] gone from the registry, reward pools and handlers (`shared/src/game/items.ts`, `server/src/game/items/skeleton-key.ts` + `index.ts`); its tests removed or rewritten (`gate-openers.test.ts`, `items.test.ts`, `effects.test.ts`, `hotbarUse.test.ts`)
- [ ] stored inventories holding `skeleton-key` still load: the id is dropped (or ignored) without errors, covered by a test
- [ ] vault openers become metal key + Lockpick Set: `docs/DUNGEON-SYSTEMS.md` rows / §7 and `room-types-11-sealed-vault` updated
- [ ] icon `ui_item_skeleton_key_01` + `itemIcon.ts` entry removed; FEATURES.md item count updated
- [ ] lint + tests pass
