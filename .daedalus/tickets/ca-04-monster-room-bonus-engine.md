---
title: Roll optional CA objectives on Monster Rooms
status: done
created: 2026-10-01
updated: 2026-10-15
---

**Goal:** A few Monster Rooms per labyrinth carry an optional CA bonus objective that pays a tier reward when completed in the room and never affects normal completion.

**Description:** Owner brief 2026-10-01: e.g. a Corrupted Gauntlet room can roll the Corrupted Gauntlet Speed-Runner CA; ignoring or failing it never blocks; not every room has one. `docs/DUNGEON-SYSTEMS.md` §8 Contexts (Monster-room bonus), §5 `bypassed` and `ca`.

**Functional requirements:**
- At board generation: eligible rooms = `task` rooms whose task `activity` has an enabled CA with context `monster-bonus`; each eligible room gets a bonus with `rules.ca.monsterBonusChance` (dev 0.15), at most `rules.ca.monsterBonusMaxPerLabyrinth` (dev 3); one CA picked among the activity's candidates; deterministic per seed.
- `Room.caBonus = { caId }`; never on boss, teleport, start, chest, special or trial rooms; prestige CAs never (registry validation).
- Counting scope `rules.ca.monsterBonusScope` (dev `'in-room'`): a completion counts only while `currentRoom` is that room and the team has not already completed the room's CA bonus.
- Bonus completion → `grantCaReward` (`ca-02`) with source `ca-bonus`; state `TeamState.ca.roomBonus[roomId] = 'done' | 'forfeited'`.
- Never touches `currentRoomDone`, `progress` or `completed`; the room's normal task completes exactly as without a bonus.
- Forfeit: room bypassed (Cloak) → forfeited; leaving a room counts as nothing (a later return may still complete it while in-room, unless `rules.ca.monsterBonusForfeitOnLeave` true, dev false).

**Technical notes:**
- Generator hook in `server/src/game/boards/grid.ts` after rooms are built (uses the existing `mulberry32` stream or a sub-seed so adding bonuses does not reshuffle tasks); distribution integration with `room-types-02-generator-distribution`.
- `Room.caBonus` and `TeamState.ca` in `shared/src/game/types.ts`; defaults in `initialState` / `normalizeState` (`shared/src/game/engine.ts`).
- Router handler `onCaCompleted` (`sys-10`) checks the scope; fog: `buildTeamView` (`shared/src/game/view.ts`) exposes `caBonus` only where the room's task is visible.
- `validateBoard` (`shared/src/game/validate.ts`): a `caBonus` CA exists, is enabled and has `monster-bonus`.

**Dependencies:** Blocked by: `ca-01-registry`, `ca-02-tiers-and-rewards`, `ca-03-detection`, `room-types-02-generator-distribution`

Acceptance criteria:
- [x] Over 200 seeds per shape (7×7, 6×8, 10×5): bonuses only on eligible task rooms, ≤ max per labyrinth, mean rate ≈ chance (±3 pp)
- [x] Same seed → same bonus rooms; `monsterBonusChance: 0` → none
- [x] Engine test: completing the CA in-room grants one reward and leaves `currentRoomDone` unchanged; outside the room nothing happens
- [x] Bypassed room → forfeited, no reward
- [x] The normal task of a bonus room completes and moves on identically to a room without one (the bonus never touches task, progress or completion; route test)

Notes (2026-10-15): built. `addCaBonuses` (grid.ts, own stream), `caBonusOn` / `caBonusState` (shared `caBonus.ts`), hook in `recordCaCompletion`, `RoomView.caBonus`, validator check, CA bonus rules in `boardShape`. Kept `TeamState.ca.roomBonus: RoomId[]` (done); forfeited = the room is in `bypassed`. Not built: `monsterBonusForfeitOnLeave` (dev false, no ask for it). The dev board got CA-activity tasks from the OSRS Wiki (Corrupted Gauntlet 7 Crystal shard, Araxxor Araxyte venom sac, Doom 100 Demon tear) → 4 bonus rooms. The board shows nothing yet: `ca-05` is the UI.

**Test scenarios:**
- Given a team that ignores the bonus, when it finishes the drop task, then it moves on with the normal reward only.
- Given the Speed-Runner CA arriving while the team stands in the next room, then no bonus (in-room scope).
- Given a non-repeatable `ca-unlock` CA already owned by every member, then only manual proof can complete it (one-time caveat).
- Given two teams in the same bonus room, then each can earn the bonus once for itself (multi-team); reload keeps `done`.
