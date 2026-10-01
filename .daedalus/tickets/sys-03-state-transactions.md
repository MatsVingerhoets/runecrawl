---
title: Make team-state changes transactional and multi-team safe
status: doing
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** Every change to one or more teams' state runs in one database transaction with row locks, so drops, item uses and admin fixes never overwrite each other.

**Description:** Today `loadState` → engine → `saveState` is a read-modify-write without locks; a Dink drop and a Thief's Hand landing together lose one update. Owner brief 2026-10-01 adds items that touch two teams at once. `docs/DUNGEON-SYSTEMS.md` §9 defines `withTeamStates`; §5 lists the new `TeamState` fields.

**Functional requirements:**
- `withTeamStates(db, teamIds, fn)`: one transaction; `SELECT … FOR UPDATE` on the `team_state` rows in team-id order (no deadlocks); creates missing rows with `initialState`; passes normalized states to `fn`; writes back only states that changed; event tables written by `fn` use the same transaction.
- `fn` may return a rejection; then nothing is written.
- Migrate `moveTeam`, `openChestForTeam` (chest claim insert inside the transaction), `useKeyForTeam`, `teleportTeam`, Dink `recordLoot`, admin `fixTeamState` and `undoDrop` to it.
- Add the §5 fields to `TeamState` with safe defaults in `normalizeState`: `previousRoom`, `bypassed`, `armed`, `pouched`, `intel`, `taskModifiers`, `rewardModifiers`, `contract`, `encounter`, `pendingRewards`, `trial`, `trialsDone`, `portals`, `specialUses`, `shrine`, `ca`. Shapes may start minimal; each feature ticket fills its own.
- `previousRoom` is set on every arrival (in `arrive()`), by any method.

**Technical notes:**
- `server/src/game/service.ts`: add `withTeamStates`; keep `loadState` for read-only views. Use Drizzle `db.transaction` + `.for('update')` with `orderBy(teamState.teamId)`.
- `server/src/dink/service.ts` `recordLoot` and the `drops` insert inside one transaction.
- `server/src/admin/service.ts` `fixTeamState`, `undoDrop`.
- `shared/src/game/types.ts` `TeamState` + `normalizeState` in `engine.ts`; a `stateVersion` number so later migrations know what they read.
- No new tables here (they come with their tickets); the pattern for adding them inside `fn` is documented in a code comment.

**Dependencies:** none (can start right after `sys-00-spec-signoff`)

Acceptance criteria:
- [ ] Integration test: two concurrent updates on the same team (drop + admin inventory fix) both survive
- [ ] Integration test: two teams updating each other in opposite order (A→B and B→A) finish without a deadlock
- [ ] All existing server tests pass with the migrated actions (`routes.test.ts`, admin and Dink tests)
- [ ] `engine.test.ts`: an old saved state without the new fields normalizes to the defaults; `previousRoom` set after move and teleport
- [ ] A rejected `fn` writes nothing (test checks `updated_at` unchanged)

**Test scenarios:**
- Given a team with no `team_state` row, when the first drop arrives, then the row is created and the drop counts.
- Given two players of the same team opening the same chest at the same time, then exactly one claim row exists and the inventory gets the items once.
- Given a Dink drop arrives while an admin sets the team's room, then the final state has both the admin's room and the drop's progress in the order the locks granted.
- Given the event has 4 teams and an action locks teams C and A, then locks are taken A then C.
