---
title: Offer Monster Room rewards through Buff or Sabotage
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Completing a normal Monster Room creates a persisted pending reward where the team chooses the Buff or Sabotage pool, then accepts the rolled item into the inventory.

**Description:** Owner brief 2026-10-01: after a normal Monster Room the team chooses A Buff Pool or B Sabotage Pool; keys may also drop independently. `docs/DUNGEON-SYSTEMS.md` §6 Pending reward lifecycle, §5 `pendingRewards` / `rewardModifiers`, §9 transactions. This ticket owns the generic `PendingReward` machinery reused by chests, boss places, vault, trial, CA, anvil and joker.

**Functional requirements:**
- `applyDrop` completing a `task` room (not `bypassed`, not `boss`, first completion only) → push `{ id, stage: 'choose-pool', source: 'monster', room, createdAt }`.
- `POST /api/game/rewards/:id/choose-pool { pool: 'buff'|'sabotage' }` → roll via `reward-01` → `{ stage: 'offer', pool, items: [{ item, rarity }] }`.
- `POST /api/game/rewards/:id/accept { pick? }` → inventory += item; remove the pending entry; insert `reward_log`.
- Auto-resolve when the team leaves the room (move, teleport, any item relocation): `choose-pool` uses `rules.rewards.autoPool` (dev 'buff'), an `offer` takes its first option; logged with `auto: true`. Never blocks movement.
- Key drop: on the same completion, with `rules.rewards.keyDropChance` (dev 0.15) add a key directly (independent of pools; metal per `sys-00` Q4); logged as its own row.
- Reward modifiers hook: before rolling, consume matching `TeamState.rewardModifiers` (e.g. Blood Altar `minRarity` on `next-monster`) and record them in the log row.
- Any team member may answer; the first answer wins, a stale second answer gets 409 "already answered".

**Technical notes:**
- `PendingReward` + `pendingRewards`, `rewardModifiers` on `TeamState` in `shared/src/game/types.ts`; defaults in `initialState`/`normalizeState` (`shared/src/game/engine.ts`).
- Pure helpers in `shared/src/game/rewards.ts`: `createMonsterReward`, `choosePool`, `acceptReward`, `autoResolve(state, rules, rng)`.
- Completion hook in the progress router (`sys-10`) rather than inside `recordLoot` (`server/src/dink/service.ts`) so Dink, manual approval and admin fixes share it.
- Migration `server/drizzle/000N_reward_log.sql` + `rewardLog` in `server/src/db/schema.ts`: `id, event_id, team_id, user_id null, source, pool null, rarity, item, modifiers jsonb, auto bool, pending_id, created_at`; index (event_id, team_id).
- All endpoints go through `withTeamStates` (`sys-03`); RNG seeded from (event, pending id, step). Routes in `server/src/game/routes.ts`, WS nudge as today.

**Dependencies:** Blocked by: `reward-01-generator`, `sys-03-state-transactions`, `sys-10-progress-router`

Acceptance criteria:
- [x] Engine tests: completion creates exactly one `choose-pool`; bypassed rooms, boss rooms and re-completion create none
- [x] Route tests: choose-pool → offer → accept puts the item in the inventory and writes one `reward_log` row
- [x] Leaving the room auto-resolves (autoPool + first option) and logs `auto: true`
- [x] `keyDropChance` 0 never / 1 always adds a key; config, not a constant
- [x] Pending rewards survive a reload (`GET /api/game` returns them in `TeamView`)
- [x] Two concurrent accepts: one 200, one 409, the item granted once

**Test scenarios:**
- Given a team that completes a Monster Room via Dink, when the view reloads, then it shows the `choose-pool` stage.
- Given an `offer`, when two members press accept at the same moment, then the row lock serialises them and the item is granted once.
- Given a `choose-pool` pending and the team moves, then the buff pool is rolled and accepted automatically before the move is saved, in the same transaction.
- Given a Blood Altar modifier, when the next Monster reward rolls, then its `minRarity` applies and the modifier is consumed.
- Given a client that reconnects mid-offer, then it sees the same offer (no re-roll on read).

**Done 2026-10-02.** Engine in `shared/src/game/pending.ts` (its own file next to the generator): `earnsMonsterReward` / `monsterRewardOn` (first completion of a `task` room, not bypassed, not boss; key drop by `rewards.keyDropChance` with a metal the labyrinth's doors use), `choosePool` → `rollOffer` (consumes `rewardModifiers` for the source: highest `minRarity`, summed `extraRolls` as extra items taken together, `legendaryChanceBonus` forces a legendary), `acceptReward` (`mode: 'all' | 'pick-one'` so Greedy Hands fits later), `autoResolve`, `withdrawRoomRewards`. `PendingReward` grew `room`, `pool`, `items: { item, rarity }[]`, `mode`, `modifiers`, `createdAt`. Server: `reward_log` (migration `0006_reward_log`), `server/src/game/rewardLog.ts` (`grantRoomRewards` for Dink and the admin "room done" fix, `settleOnLeave`), `withTeamStates(…, seen, settle)` settles open offers for EVERY team whose room changed in the transaction (move, teleport, dev move, Smoke Bomb / Recall / Random Teleport / Swap Stone — the victim too, admin position fix) before the write; routes `POST /api/game/rewards/:id/choose-pool` and `/accept` (409 `already answered` / `already taken` for the second member); `TeamView.pendingRewards`; the feed shows the team's own reward rows (`rewardFeedEntry`: "X took a Shield from the Buff pool." / "Your team left before choosing: …" / "A key dropped with the loot"). Admin undo of the completing drop withdraws an unanswered offer. Client: `RewardModal` on the approved frame (choose-pool: plaque "Room cleared!", Buff / Sabotage / Later; offer: item plaque, sprite, rarity, description, "From the Buff pool. Take it?"), hero line "A Lockpick Set! Into the bag." (`rewardText.ts`), panel button "Claim your reward…" after Later. Live: https://runecrawl-dev.matsv.me/art/reward-choose-pool.png · https://runecrawl-dev.matsv.me/art/reward-choose-pool-phone.png · https://runecrawl-dev.matsv.me/art/reward-offer.png · https://runecrawl-dev.matsv.me/art/reward-taken.png. Not built here: chest contents as offers (`openChest` unchanged — waits for the mimic / chest rework so one change covers both), Lucky Coin reroll, Greedy Hands options and the Scavenger Bag extra (their item tickets; the `pick-one` mode and extra rolls are ready for them). Owner notes: the modal opens on its own the moment the room completes; the key drop's metal follows the labyrinth's doors; an admin marking a room done also pays the reward.

**2026-10-16 (owner):** the pool is drawn, not chosen: Buff with `rewards.buffChance` (0.7), else Sabotage, rolled straight into an `offer` (`drawPoolOffer`). `choose-pool` remains for old saved entries.
