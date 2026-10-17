---
title: Add Mimic chests and the mimic encounter
status: done
created: 2026-10-01
updated: 2026-10-17
---

**Goal:** Opening a mimic chest reveals the mimic and offers Fight (a mini-task that pays 2 items) or Leave, tracked per team as an encounter.

**Description:** Owner brief 2026-10-01: a Chest Room is normal or a Mimic; there is no mandatory monster task in a standard chest room. `docs/DUNGEON-SYSTEMS.md` §7 chest row, §5 `encounter`. A mimic differs from a Monster Room: the fight is optional, leaving is always allowed, and it pays from the `general` pool instead of a Buff/Sabotage choice.

**Functional requirements:**
- `open-chest` on a mimic chest does not empty it: it reveals `mimic` to that team (intel) and offers Fight / Leave.
- Fight: `TeamState.encounter = { kind: 'mimic', task, progress: {}, room }`; task picked deterministically from `rules.mimic.taskPool`; the room stays passable (`currentRoomDone` true).
- Encounter complete → `rules.mimic.fightItems` (dev 2) rolls from `general` as a pending reward (`reward-02`); the chest counts as emptied (claim row).
- Leave / moving away: encounter dropped (`rules.mimic.keepProgress` dev false); chest stays unopened for others.
- Race: `rules.mimic.reserveWhileFighting` (dev true) — while a team has an active mimic encounter the chest is reserved; other teams opening it get "a team is fighting this mimic"; reservation ends on win (emptied) or leave.
- Normal chests keep today's behaviour (`openChest`, `chest_openings`).

**Technical notes:**
- `shared/src/game/engine.ts` `openChest` → returns `'mimic'` outcome for `room.chest.mimic`; new `startEncounter`, `encounterDrop` (reuse `taskComplete` / `taskWants`).
- `server/src/game/service.ts` `openChestForTeam`: reservation via a `chest_openings.state` column (`reserved | emptied`) or a `chest_reservations` table, decided inside `withTeamStates`; migration in `server/drizzle/`.
- Progress routing: `sys-10-progress-router` sends drops to `encounter` before the room task.
- `rules.mimic`: `taskPool` (DropTask / kill task ids), `fightItems` 2, `reserveWhileFighting` true, `keepProgress` false, `stealItems` 1 (used by `room-types-05`).
- View: `RoomView.chest` gains `mimic?: 'revealed'` and `reservedByOther?: true` (no team name).

**Dependencies:** Blocked by: `room-types-01-kinds-and-view`, `reward-02-pending-rewards`, `sys-10-progress-router`

Acceptance criteria:
- [x] `engine.test.ts`: mimic open reveals and starts no reward; fight + matching drops completes the encounter
- [x] Completion creates a pending reward of `fightItems` items from `general` and a claim row
- [x] Leaving drops the encounter; another team can then open the chest
- [x] Reservation: a second team gets the reserved reason while the first fights (integration test)
- [x] Panel shows Fight / Leave + reward preview; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given team A fights the mimic and team B opens it, then B is refused; when A leaves, B can open and fight.
- Given A completes the fight, when B enters, then the chest shows emptied.
- Given A reloads mid-fight, then the encounter and its progress are shown unchanged.
- Given a drop that matches both the encounter and nothing else, then it counts for the encounter only.
- Given `fightItems: 3` in the event override, then the reward has 3 items.

2026-10-17: owner changed the rules: every team can enter and fight its own mimic (no reservation) and every chest is looted by every team, each its own roll (1 B); mimic task = own list (2 A); reveal = hero line + modal with an RD icon (3 A). BUILT: `shared/src/game/mimic.ts` (`openChestFor`, `fightMimic`, `mimicRewardOn`), generator `mimicTask`, room action `chest.fight`, win in `grantRoomRewards`, view `chest.mimic`, modal + plaque + preview. The reservation criteria and scenarios above are void. Awaiting the owner's verdict; desktop only (no 390 px).
- 2026-10-17: owner: "looks like it is working, art looks nice too" → done; mimic icon approved.
