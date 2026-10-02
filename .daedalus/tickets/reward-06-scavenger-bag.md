---
title: Add Scavenger Bag (+1 Common on the next Monster Room)
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** An armed Scavenger Bag gives one extra Common item when the team completes its next Monster Room, then is used up.

**Description:** Owner brief 2026-10-01: Scavenger Bag — the next completed Monster Room gives +1 additional Common, consumed when triggered. `docs/DUNGEON-SYSTEMS.md` §3 #20 (`scavenger-bag`, arm) and §6 Extras.

**Functional requirements:**
- Use from the hotbar arms it (`TeamState.armed`), out of the inventory, not stealable.
- Triggers on the next completed Monster Room (not bypassed, first completion); creates a separate `offer` with `source: 'scavenger'`: `rules.scavengerBag.count` (dev 1) items at `rules.scavengerBag.rarity` (dev 'common') from `rules.scavengerBag.pool` (dev 'general').
- Boss rooms do not trigger it unless `rules.scavengerBag.includesBoss` (dev false); then it stays armed.
- Consumed in the same transaction that creates the extra offer; the normal Buff/Sabotage choice is unaffected.
- The extra offer follows the normal lifecycle (Take, Lucky Coin reroll, auto-resolve on leaving); Greedy Hands does not apply unless `greedyHands.appliesToExtras`.

**Technical notes:**
- Handler `server/src/game/items/scavenger-bag.ts` via `sys-04` (activation `arm`).
- Hook in the Monster-completion path of `reward-02` (`createMonsterReward` in `shared/src/game/rewards.ts`), called from the progress router (`sys-10`).
- `reward_log` row with `source: 'scavenger'`; feed entry (`sys-11`) "Scavenger Bag found <item>".
- All numbers from `DEFAULT_RULES.scavengerBag` in `shared/src/game/rules.ts`, none in the handler.

**Dependencies:** Blocked by: `reward-02-pending-rewards`, `sys-04-use-item-pipeline`

Acceptance criteria:
- [x] Arming moves the bag from the inventory to `armed`
- [x] Next Monster completion creates the normal `choose-pool` plus one Common `scavenger` offer; the bag is gone
- [x] Cloak-bypassed rooms and boss rooms (default) do not trigger it; the bag stays armed
- [x] `includesBoss` true triggers it on a boss clear
- [x] Count/rarity/pool overrides change the extra (tested with count 2, rarity 'uncommon')

**Test scenarios:**
- Given an armed bag and a room already completed earlier, when the team re-enters it, then nothing triggers.
- Given an armed bag and a completion racing with a Thief's Hand on the team, then the bag is not stealable and the transaction order keeps both effects.
- Given the team leaves before answering, then both the pool choice and the extra auto-resolve.
- Given two bags (if stacking is allowed by rules), then only one triggers per completion.

**Done 2026-10-02.** `scavengerOn` in `shared/src/game/pending.ts` (called by `monsterRewardOn`, so Dink and the admin "room done" fix share it): first completion of a task room, or a boss clear with `scavengerBag.includesBoss` (`earnsBossClear`), while a `scavenger-bag` is armed → one `offer` `{ source: 'scavenger', pool, items: count × roll(rarity) }`, listed after the pool choice so the team answers that first; one bag per completion; the bag leaves `armed` in the same transaction. Handler `server/src/game/items/scavenger-bag.ts` is empty on purpose (arming is the pipeline's job). The pipeline's `armed` result now carries `detail.armed = item`, so the hero says "Bag armed. The next Monster Room we clear gives an extra find." and the panel lists "Armed: …" (`TeamView.state.armed`). Feed: "X took a Shield the Scavenger Bag found." / auto variant. Live: arm → Dink completion → pool offer → the scavenger offer appears next (https://runecrawl-dev.matsv.me/art/reward-scavenger-offer.png: "Your Scavenger Bag found this. Take it?"). Note: the extra is logged with `modifiers: ['scavenger-bag']`; Greedy Hands on extras follows `greedyHands.appliesToExtras` in `reward-05`.
