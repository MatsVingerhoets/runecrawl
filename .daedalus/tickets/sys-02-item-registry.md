---
title: Add the item registry for the final 30 items
status: done
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** One registry in `shared/` describes all 30 final items, so pools, targeting, the hotbar order and the rulebook all read from the same data.

**Description:** Owner brief 2026-10-01 fixed the item list. `docs/DUNGEON-SYSTEMS.md` §3 gives each item's id, rarity, pool, target, hostile flag and activation; old backlog ids are migrated on load (§3, §12 Q5).

**Functional requirements:**
- `ItemDef`: `id`, `name`, `rarity` (`common | uncommon | rare | legendary`), `pools`, `target`, `hostile`, `activation` (`use | held | arm`), `description`, `stealable` (default true unless legendary).
- All 30 items from the §3 table with exactly those ids (`cloak`, `boss-locator`, `shield`, `mimic-detector`, `clairvoyance`, `random-teleport`, `curse-of-burden`, `thiefs-hand`, `key:<metal>`, `smoke-bomb`, `lucky-coin`, `recall-stone`, `tracking-rune`, `ancient-compass`, `bait-chest`, `footprints`, `lockpick-set`, `swap-stone`, `greedy-hands`, `scavenger-bag`, `mirror-charm`, `dungeon-compass`, `mimic-lure`, `cartographers-ink`, `skeleton-key`, `sealed-pouch`, `portal-anchor`, `treasure-map`, `oracle-eye`, `blood-contract`).
- Keys stay one def family: `key:bronze`, `key:iron`, `key:steel` resolve through `itemDef(id)` (unless `sys-00` Q4 picks one generic key).
- Helpers: `itemDef(id)`, `isItem(id)`, `itemsByRarity`, `itemsInPool(pool)`, `rarityRank`, `nextRarity`.
- `normalizeState` migrates old ids per the `sys-00` answer to Q5 (dev proposal: `steal` → `thiefs-hand`, `skip` → `cloak`, `dash` dropped, old 3×3 `clairvoyance` kept as the new one-room `clairvoyance`); unknown ids are kept but flagged, never crash.
- Rulebook text: the client shows `description` as the item tooltip / info text.

**Technical notes:**
- New `shared/src/game/items.ts`; export from `shared/src/game/index.ts`. `ItemType` in `types.ts` stays `string` (keys are parametric).
- Pool membership in the registry is the default only; weights live in `rules.rewards.pools` (`sys-01`). The `target` field uses a small union (`none | current-room | room | known-chest | adjacent-gate | team | direction | own-item | pending-reward | team+task`) that `sys-04`, `sys-12`, `sys-13` read.
- `normalizeState` in `shared/src/game/engine.ts`: add the id migration (pure, tested in `engine.test.ts`).
- `client/src/game/hotbarUse.ts`: replace the hardcoded `ITEM_ORDER` with an order derived from the registry (keys by metal, then rarity, then name); update `hotbarUse.test.ts`.
- Effects are NOT in this ticket (handler map is `sys-04`).

**Dependencies:** Blocked by: `sys-01-rules-config`

Acceptance criteria:
- [x] `items.test.ts`: 30 entries, unique ids, every legendary has `stealable: false`, hostile = exactly `curse-of-burden`, `thiefs-hand`, `swap-stone`, `blood-contract` (+ `bait-chest` as room trap)
- [x] `engine.test.ts`: a saved state with `steal`/`skip`/`dash`/old `clairvoyance` normalizes as decided in `sys-00`
- [x] `hotbarUse.test.ts`: slot order comes from the registry; no hardcoded id list left in `hotbarUse.ts`
- [x] Hotbar tooltip shows the registry name + description; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given an inventory `{ steal: 2 }` saved before the migration, when the state loads, then it has `{ 'thiefs-hand': 2 }` (if Q5 confirmed) and saving it again is stable.
- Given an inventory with an unknown id `foo`, when it loads, then the item stays and the hotbar shows it last with its raw name.
- Given `itemsInPool('buff')`, then no key and no hostile item is in it.
- Given `nextRarity('legendary')`, then it returns null (Anvil cannot upgrade a legendary).

**Done 2026-10-01:** `shared/src/game/items.ts` (29 named items + the `key:<metal>` family = 30; `ItemDef` adds `hostile: 'none' | 'team' | 'trap'` and `relocates` for Portal Anchor; `compareItems`, `itemName`, `migrateInventory`, `RETIRED_ITEMS`), `normalizeState` migrates per the owner's Q5 answer (Steal → Thief's Hand, Dash + Skip removed, Clairvoyance kept, unknown ids kept and shown raw last). Hotbar order + tooltip (name, count, description) from the registry; `/preview?scene=hotbar` shows five items. Placeholder board chests use final ids. Tests: `items.test.ts` (9), engine migration, hotbar order — 213 green, lint green. Verified desktop + 390 px.
