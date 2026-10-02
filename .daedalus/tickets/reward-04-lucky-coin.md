---
title: Add Lucky Coin rerolls on pending rewards
status: doing
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** A team holding a Lucky Coin can spend it to reroll any pending reward offer with the same rarity and reward rules.

**Description:** Owner brief 2026-10-01: Lucky Coin rerolls a reward using the same rarity/reward rules. `docs/DUNGEON-SYSTEMS.md` §3 #11 (`lucky-coin`, uncommon, target "a pending reward") and §6 step 2.

**Functional requirements:**
- `POST /api/game/rewards/:id/reroll` valid on any `offer` stage, whatever the source (monster, chest, boss, vault, trial, CA, anvil, joker).
- Reroll repeats the offer's original generator call: same pool, same `minRarity`/`maxRarity`/`excludeIds`, same option count; the rarity is re-rolled unless `rules.luckyCoin.keepRarity` (dev false), in which case `opts.rarity` = the current rarity.
- A forced-rarity offer (boss placement, guaranteed rare) keeps its forced rarity regardless of `keepRarity`.
- One coin per reroll, multiple coins allowed in sequence; validate first (offer exists, coin held) and consume only then.
- The replaced item is never granted; the pending entry stores `rerolls` count; a `reward_log`/`item_events` row records old → new.
- `choose-pool` stage cannot be rerolled (nothing rolled yet): rejected with a reason, coin kept.

**Technical notes:**
- Store the original call on the offer (`PendingReward.roll = { pool, opts }`) in `reward-02` so the reroll is exact; pure `rerollOffer(state, id, rules, rng)` in `shared/src/game/rewards.ts`.
- Item handler `server/src/game/items/lucky-coin.ts` via the use-item pipeline (`sys-04`) with target = pending reward id, or the dedicated route calling the same handler; one `withTeamStates` transaction.
- RNG seed includes the reroll index so rerolls differ but stay deterministic in tests.
- Greedy offers (3 options) reroll all 3 (`reward-05`).

**Team control (sys-16):** the Reroll button sends the seen `rev`; two members rerolling the same offer at once → one coin spent, the other kept (`stale`). DB test required (moved here from sys-16, the coin flow did not exist yet).

**Dependencies:** Blocked by: `reward-02-pending-rewards`

Acceptance criteria:
- [ ] Reroll consumes exactly one coin and replaces the offer; the old item is not in the inventory
- [ ] `keepRarity` false re-rolls rarity, true keeps it (both covered by tests)
- [ ] Forced-rarity offers keep their rarity
- [ ] Two coins allow two rerolls; zero coins → 400 with a reason
- [ ] Reroll on `choose-pool` is rejected and the coin is kept
- [ ] The reroll is logged (old item, new item, coin)

**Test scenarios:**
- Given a chest offer of `footprints` and one coin, when rerolled, then a new offer from `general` appears and the coin count is 0.
- Given two members rerolling the same offer at once, then one succeeds; the other gets 409 and keeps the coin.
- Given a reroll and then the team leaves the room, then auto-resolve takes the new offer, never the replaced one.
- Given a Lucky Coin held inside a Sealed Pouch, then spending it on a reroll un-pouches/consumes it per §5.
