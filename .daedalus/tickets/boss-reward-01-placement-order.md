---
title: Award boss clear placements race-safely
status: done
created: 2026-10-01
updated: 2026-10-03
---

**Goal:** The 1st, 2nd and 3rd team to clear each dungeon boss get a Legendary, Rare and Common reward, with places decided correctly even when two clears arrive at the same moment.

**Description:** Owner brief 2026-10-01: boss placement per dungeon boss — 1st Legendary, 2nd Rare, 3rd Common — with completion-order tracking, race handling, reward assignment and persistence. `docs/DUNGEON-SYSTEMS.md` §6 Boss placement, §5 `boss_clears`, §9 board-wide races.

**Functional requirements:**
- When a `boss` room task completes (first completion, not bypassed), insert a `boss_clears` row with the next place for that (event, boss room).
- Reward per place from `rules.bossPlacement.rewards` (dev `['legendary','rare','common']`); places beyond the list get no reward but are still recorded.
- Reward = pending `offer` (`source: 'boss'`, forced `rarity`, pool `rules.bossPlacement.pool` dev 'general') through `reward-02`; Greedy / Lucky Coin apply.
- Cursed Shrine: active `rewardModifiers` for `next-boss` add `shrine.extraRolls` rolls with `shrine.minRarity` on top, then are consumed (`room-types-10`).
- Applies to every labyrinth's boss, including the final one.
- Admin undo of the boss drop does NOT reshuffle places: the row stays, marked `voided`, with a logged admin action; later teams keep their place; the admin may grant/revoke rewards manually. Rule written in DECISIONS.md.

**Technical notes:**
- Migration + `bossClears` in `server/src/db/schema.ts`: `event_id, boss_room, team_id, place, cleared_at, voided bool`; unique (event_id, boss_room, team_id) and (event_id, boss_room, place).
- Place assigned inside the `withTeamStates` transaction that completes the boss task (Dink `recordLoot` → progress router `sys-10`): `pg_advisory_xact_lock(hash(event, boss_room))`, then `count(*) + 1`; on unique violation (23505) retry once as a fallback.
- Same transaction writes the pending offer and `reward_log`; WS nudge to every team of the event after commit (placements are public).
- Pure `placementReward(place, rules)` in `shared/src/game/rewards.ts`.

**Dependencies:** Blocked by: `reward-02-pending-rewards`, `sys-03-state-transactions`

Acceptance criteria:
- [x] Migration with both unique indexes; Drizzle schema matches
- [x] Sequential clears by 4 teams → places 1–4, rewards legendary/rare/common/none
- [x] Concurrency test: two clears fired in parallel get places 1 and 2, never both 1, never a gap
- [x] A team re-completing or a duplicate Dink webhook never gets a second row
- [x] Shrine bonus adds the extra roll(s) and is consumed; overriding `bossPlacement.rewards` changes the rewards
- [x] Undoing the boss drop voids the row without changing other teams' places (test + DECISIONS entry)

**Test scenarios:**
- Given two teams whose final boss drops arrive in the same millisecond, when both transactions run, then the advisory lock serialises them: 1st and 2nd.
- Given a 5th team on an event configured for more teams, then it gets a place 5 row and no reward.
- Given the team leaves the boss room without taking the offer, then it auto-resolves (forced rarity kept).
- Given a server restart between clear and accept, then the offer is still pending and the place is unchanged.
- Given a Cloak used in the boss room (if allowed), then no clear row is written.

**Done 2026-10-03.** `boss_clears` (migration `0008_boss_clears`, unique (event, boss, team) and (event, boss, place)). `recordBossClear` in `server/src/game/rewardLog.ts` runs inside the completing `withTeamStates` transaction (Dink via `grantRoomRewards`, the admin "room done" fix too): `pg_advisory_xact_lock(hashtext(event|boss))`, then count + 1; a team with a row already gets no second row and no second offer (no 23505 retry needed: the lock serialises, the read excludes the duplicate). Shared `placementReward(place, rules)`, `bossRewardOn` (forced rarity from `bossPlacement.rewards`, pool `bossPlacement.pool`, `next-boss` modifiers add extra rolls / minimum / legendary bonus and are consumed — the legendary bonus is rolled BEFORE the forced rarity so a Cursed Shrine can lift a common place), `ordinal`. The offer carries `place`; the modal titles it "1st place!" and asks "Your 1st-place reward for the boss. Take it?"; feed "X took the boss placement reward: …". `reward_log` is written on accept (the pending offer is the record until then — same as every other source). Admin undo of the clearing drop: `voidBossClear` marks the row (place kept), `withdrawRoomRewards` now drops every unanswered offer of that room (pool, scavenger, boss). Tests: `server/src/game/bossClears.test.ts` (parallel clears → places 1 and 2, then 3 and 4 with legendary / rare / common / none; re-completion → no row; undo → voided, others unchanged), `pending.test.ts` (places, overrides, shrine, Lucky Coin keeps the place rarity, Greedy on a legendary place). Live: https://runecrawl-dev.matsv.me/art/reward-boss-place.png (Tombs of Amascut cleared 1st → legendary Boss Locator). **Owner note:** the placement modal opens the moment the clear lands, over the boss death + exit door sequence (4.9 s) — `boss-reward-02` should hold it until the door has opened. Standings, badges and the board-wide feed line are `boss-reward-02`.
