---
title: Add Bait Chest traps
status: done
created: 2026-10-01
updated: 2026-10-17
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
- [x] Placement rejected for uncompleted, bypassed, non-monster or already-trapped rooms (item kept)
- [x] Victim's room drops do not count until the bait encounter completes (engine test)
- [x] Shield blocks (for that team; the trap stays for the others), shield consumed, both teams' feeds; Mirror ignored
- [x] Placer and teams that completed the room never trigger it (engine + integration tests)
- [x] Board mark per the owner: a caught team sees the mimic beside the room's enemy until beaten; task card, hero line, modal verified at 1280

**Test scenarios:**
- Given A traps room R, when B and C enter R at the same moment, then exactly one of them gets the encounter.
- Given B holds a Shield, when B enters R, then the trap is destroyed and C entering later gets nothing.
- Given B beats the bait, then B gets no reward and the room's task starts counting.
- Given B leaves R by Smoke Bomb mid-encounter, then the trap stays fired (not re-armed).
- Given a reload, then A still sees the trap marker and B still sees the encounter progress.

2026-10-17: BUILT with the owner's rule B (every rival team that walks in, each fights it once) — not the first-team-only rule above. No `room_traps` table: the placer's `TeamState.traps` holds its rooms, the caught team's `TeamState.baited` the rooms it beat or blocked; `springBait` runs for every team that changed rooms inside `withTeamStates` (walks, teleports, swaps). Fight = a mimic task from `mimic.taskPool` (by room id); drops go to it first; beaten → the room's task counts; pays nothing (`baitChest.rewardItems` rule removed). A Smoke Bomb out drops the fight; it catches the team again on return until beaten. Shield blocks for that team only. Feed: the placer's `bait-chest` event aimed at the caught team (toast for the victim: "…: it caught you"). Task card "Bait Chest", hero "A Bait Chest! We have to beat it before this room counts.", placement line "The bait is set…". Preview `&bait=<id>|all`. No board mark yet.

2026-10-17: owner: the catch must also pop up the modal → `ModalKind` 'bait' (`specialRoomHere` returns the caught room as kind 'bait'), RD item icon, text with the task, no actions, close button "Fight it"; a tap on the own room reopens it. Capture `/art/bait-chest-modal-1280.png`.

2026-10-17: owner: Shield blocks for that team only (yes), caught again after a Smoke Bomb (yes), and a caught team that got away sees the mimic in the room beside the monster sprite → built (`intel.bait`, `RoomView.bait.known`, `baitMimic` content, `BAIT_PAIR_SHIFT`). Captures `/art/bait-chest-board-1280.png`, `-zoom.png`. Waiting for the owner's look.

2026-10-17: owner: "yea this looks good" → DONE.
