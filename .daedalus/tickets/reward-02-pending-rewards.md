---
title: Offer Monster Room rewards through Buff or Sabotage
status: doing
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
- [ ] Engine tests: completion creates exactly one `choose-pool`; bypassed rooms, boss rooms and re-completion create none
- [ ] Route tests: choose-pool → offer → accept puts the item in the inventory and writes one `reward_log` row
- [ ] Leaving the room auto-resolves (autoPool + first option) and logs `auto: true`
- [ ] `keyDropChance` 0 never / 1 always adds a key; config, not a constant
- [ ] Pending rewards survive a reload (`GET /api/game` returns them in `TeamView`)
- [ ] Two concurrent accepts: one 200, one 409, the item granted once

**Test scenarios:**
- Given a team that completes a Monster Room via Dink, when the view reloads, then it shows the `choose-pool` stage.
- Given an `offer`, when two members press accept at the same moment, then the row lock serialises them and the item is granted once.
- Given a `choose-pool` pending and the team moves, then the buff pool is rolled and accepted automatically before the move is saved, in the same transaction.
- Given a Blood Altar modifier, when the next Monster reward rolls, then its `minRarity` applies and the modifier is consumed.
- Given a client that reconnects mid-offer, then it sees the same offer (no re-roll on read).
