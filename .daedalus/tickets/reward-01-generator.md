---
title: Add the seeded reward generator
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** One pure, seeded function rolls every item reward (Monster pools, chests, boss places, vault, trial, CA, anvil, joker) from configured pools, so all sources share the same odds rules.

**Description:** Owner brief 2026-10-01: after a Monster Room the team picks a Buff or Sabotage pool and the probabilities must be configurable. `docs/DUNGEON-SYSTEMS.md` §6 Generator: rarity first, then an item of that rarity, with a rarity fallback.

**Functional requirements:**
- `roll(pool, rules, rng, opts)` → `{ item, rarity }`; `opts`: `minRarity`, `maxRarity`, `rarity` (forced, skips the rarity roll), `excludeIds`.
- Rarity roll uses `rules.rewards.pools[pool].rarityWeights`, clipped to `[minRarity, maxRarity]`; item roll uses `itemWeights` (missing = 1) among pool items of that rarity minus `excludeIds`.
- No item at the rolled rarity → walk `rules.rewards.rarityFallback` (dev default: next lower, then next higher), still inside min/max; nothing left → `{ ok: false, reason }`, never a throw mid-transaction.
- `rollDistinct(n, pool, rules, rng, opts)` → n distinct items of ONE rarity (for Greedy Hands); fewer candidates than n → returns what exists (documented).
- Pool membership: `buff` / `sabotage` from `ItemDef.pools`; `general` = every item except keys (spec §6), overridable by `rules.rewards.pools.general.items`.
- Config validation (hooked into `validateRules` of `sys-01`): every pool item exists in the registry, weights ≥ 0, every pool has at least one item with weight > 0 at some reachable rarity, keys never in a pool.

**Technical notes:**
- New `shared/src/game/rewards.ts`, exported from `shared/src/game/index.ts`; reads `ITEMS` from `shared/src/game/items.ts` (`sys-02`), never imports rules globally.
- `rng` is an injected `() => number` (seeded per action on the server, §9); add a small seeded PRNG helper (e.g. mulberry32) in `shared/src/game/rng.ts` if `sys-03` does not provide one.
- Dev defaults in `DEFAULT_RULES.rewards.pools` (`shared/src/game/rules.ts`): buff common 55 / uncommon 28 / rare 14 / legendary 3; sabotage rare 92 / legendary 8 with `itemWeights['swap-stone']` 0.5; general uses its own weights (owner to balance). No numbers in `rewards.ts`.
- Rarity order is a single exported constant `RARITIES` (`common < uncommon < rare < legendary`); that order is not a balancing number.

**Dependencies:** Blocked by: `sys-01-rules-config`, `sys-02-item-registry`

Acceptance criteria:
- [x] `rewards.test.ts`: the same seed gives the same result; 20 000 seeded rolls of `buff` land within ±1.5 pp of the configured rarity weights
- [x] `itemWeights` respected — tested on the `general` pool (0.5 on the Swap Stone ≈ half the rate of another legendary): **the sabotage pool's only legendary IS the Swap Stone, so the dev-default `itemWeights['swap-stone'] 0.5` weighs against nothing there** — owner question: was the intent a lower legendary rarity weight for sabotage?
- [x] `minRarity` / `maxRarity` / `rarity` / `excludeIds` honoured, including fallback when the forced rarity is empty (both fallback orders)
- [x] `rollDistinct(3)` returns 3 distinct ids of one rarity, or all candidates when fewer exist
- [x] Invalid configs rejected with a path: negative weights by `validateRules` (sys-01); unknown item / key / item outside the pool / pool that cannot roll by `validatePools` in `rewards.ts`, run through `resolveEventRules` (the server's `rulesFor` and the admin's rules endpoints use it)
- [x] No hardcoded weights in `rewards.ts` (the only literals are the rarity bounds 'common' / 'legendary' as defaults for min / max)

**Test scenarios:**
- Given `sabotage` with `minRarity: 'legendary'`, when rolled, then only `swap-stone` (or another legendary sabotage item) comes back.
- Given an override that removes every rare from `buff`, when a rare is rolled, then the fallback gives an uncommon (next lower) and the result reports the actual rarity.
- Given `excludeIds` containing every item of the pool, then `roll` returns `ok: false` with a reason.
- Given a weight override of 0 for all buff legendaries, then 20 000 rolls never produce a legendary.

**Notes (2026-10-02, done):**
- `shared/src/game/rewards.ts`: `roll`, `rollDistinct`, `rollRarity`, `fallbackOrder`, `poolItems`, `validatePools`, `resolveEventRules`. Membership = `ItemDef.pools` from the registry (`general` = every non-key item); a `rules.rewards.pools.general.items` override was NOT added — `PoolRules` (sys-01) has no `items` key and nothing needs it yet; add it with a ticket if the owner wants a narrower general pool.
- `validateRules` lives in `rules.ts`, which the registry imports, so the registry-aware check could not go inside it: `resolveEventRules` = `resolveRules` + `validatePools`, throwing the same `RulesError`. Server `rulesFor` and admin `eventRules` / `setEventRules` use it.
- Items with weight 0 count as absent for the fallback walk (a rarity whose items are all weighted 0 falls through).
