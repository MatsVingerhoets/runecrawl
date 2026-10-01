---
title: Add Bait Chest traps
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** A team can plant a fake Mimic in a room it completed; the first other team entering must beat a Mimic mini-task before its drops count for the room's real task.

**Description:** Owner brief 2026-10-01: Bait Chest / Mimic Trap — choose a room your team already completed, place a fake Mimic encounter; Shield blocks where appropriate. `docs/DUNGEON-SYSTEMS.md` §3 #15, §4 (room trap), §5 `room_traps`. It differs from a mimic chest (`room-types-04`): it is hostile, not optional, pays nothing and sits in a Monster Room, not a chest.

**Functional requirements:**
- Use with a target room in the user team's `completed` (Monster Rooms only, not bypassed, not boss/teleport/start); one trap per room (reason otherwise); item consumed on placement.
- Fires for the first other team that enters the room and has not completed it: `encounter = { kind: 'bait', task, progress, room }`, task from `rules.baitChest.taskPool` (dev: the `rules.mimic.taskPool`); the room's own task makes no progress until the encounter is done.
- Resolution (§4): Shield blocks (trap destroyed, shield consumed, logged `blocked:shield`); Mirror Charm and Portal Anchor do not apply.
- Never fires on the placer team or on teams that already completed the room (trap stays armed for the next eligible team).
- Reward for beating it: `rules.baitChest.reward` (dev `none`); trap row marked fired/beaten.
- Placer notified on fire / block / beaten (feed `sys-11`); placer sees own traps on the board; victim learns the placer if `hostile.revealAttacker`.

**Technical notes:**
- Table `room_traps` (event_id, room_id, team_id, item, created_at, fired_by, fired_at, outcome); unique (event_id, room_id) where not fired → one live trap per room; migration in `server/drizzle/`.
- Firing in `arrive` handling in `server/src/game/service.ts` (`moveTeam`, teleports, Random Teleport, Swap) inside `withTeamStates`; the trap row lock decides races between two teams entering together.
- Hostile chain via `sys-05-hostile-resolution` with `kind: 'room-trap'`; target selection via `sys-12-board-target-mode`.
- `sys-10` router: `encounter` before room task, so the room task is gated.

**Dependencies:** Blocked by: `room-types-04-mimic-chests`, `sys-05-hostile-resolution`, `sys-12-board-target-mode`

Acceptance criteria:
- [ ] Placement rejected for uncompleted, bypassed, non-monster or already-trapped rooms (item kept)
- [ ] Victim's room drops do not count until the bait encounter completes (engine test)
- [ ] Shield blocks: trap gone, shield consumed, both teams notified; Mirror ignored
- [ ] Placer and teams that completed the room never trigger it (integration test)
- [ ] Placer's trap marker + victim encounter panel; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given A traps room R, when B and C enter R at the same moment, then exactly one of them gets the encounter.
- Given B holds a Shield, when B enters R, then the trap is destroyed and C entering later gets nothing.
- Given B beats the bait, then B gets no reward and the room's task starts counting.
- Given B leaves R by Smoke Bomb mid-encounter, then the trap stays fired (not re-armed).
- Given a reload, then A still sees the trap marker and B still sees the encounter progress.
