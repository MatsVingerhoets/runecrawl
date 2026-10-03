---
title: Award boss clear placements race-safely
status: doing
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
- [ ] Migration with both unique indexes; Drizzle schema matches
- [ ] Sequential clears by 4 teams → places 1–4, rewards legendary/rare/common/none
- [ ] Concurrency test: two clears fired in parallel get places 1 and 2, never both 1, never a gap
- [ ] A team re-completing or a duplicate Dink webhook never gets a second row
- [ ] Shrine bonus adds the extra roll(s) and is consumed; overriding `bossPlacement.rewards` changes the rewards
- [ ] Undoing the boss drop voids the row without changing other teams' places (test + DECISIONS entry)

**Test scenarios:**
- Given two teams whose final boss drops arrive in the same millisecond, when both transactions run, then the advisory lock serialises them: 1st and 2nd.
- Given a 5th team on an event configured for more teams, then it gets a place 5 row and no reward.
- Given the team leaves the boss room without taking the offer, then it auto-resolves (forced rarity kept).
- Given a server restart between clear and accept, then the offer is still pending and the place is unchanged.
- Given a Cloak used in the boss room (if allowed), then no clear row is written.
