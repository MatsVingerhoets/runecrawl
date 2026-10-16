---
title: Add Trial Chamber challenges and tracking
status: done
created: 2026-10-01
updated: 2026-10-16
---

**CLOSED 2026-10-16, REMOVED (owner: "the trial chamber can be removed").** The Hall of Champions covers the optional hard challenge. The kind, its rules, state fields, tracker and generator placement were deleted from the code. Kept for history only.

**Goal:** Each Trial Chamber holds an optional high-difficulty OSRS challenge with a known premium reward that a team can accept, track while inside and complete for that reward.

**Description:** Owner brief 2026-10-01 (trial generation, accept/decline, progress tracking, rewards, room completion behaviour, testing), e.g. "Kill 50 Zulrah". `docs/DUNGEON-SYSTEMS.md` §7 trial row, §5 `trial`, `trialsDone`. It differs from a Blood Contract: self-chosen, never blocks movement or other tasks, and pays a reward.

**Functional requirements:**
- Generation: each trial room gets `room.trial = { task, reward }` picked deterministically per seed from `rules.trial.pool` (kill-count and drop tasks only; never a prestige CA or a Monster task of the same labyrinth); reward from `rules.trial.reward` (dev: 1 guaranteed rare + 1 `general` roll).
- The room has no blocking task: `currentRoomDone` true on arrival, moves always allowed.
- Accept → `TeamState.trial = { room, progress: {} }`; Leave → nothing. One trial at a time per team.
- Progress counts only while the team is in that chamber; leaving keeps progress when `rules.trial.keepProgress` (dev true) and resumes on return, else resets.
- Completion → pending reward (`reward-02`), `trialsDone += room`, `trial = null`; a completed trial cannot be repeated by that team.
- A Blood Contract on the team pauses trial progress (§5: no dungeon task progresses).

**Technical notes:**
- Generator step in `server/src/game/boards/grid.ts` after kind assignment (`room-types-02`); trial tasks are `DropTask` or the kill task type from `sys-09-kill-count-tasks`.
- Progress routing in `sys-10-progress-router` (built 2026-10-02): encounter → contract → trial (if `trial.room === currentRoom` and `room.trial.task` exists) → room task; `Room.trial?: { task }` already exists as a stub, add `reward`.
- Accept/leave via `server/src/game/rooms/trial.ts` behind `POST /api/game/room-action`.
- `rules.trial`: `pool`, `reward`, `keepProgress`, `perLabyrinth` (from `rooms.distribution.trial`).

**Dependencies:** Blocked by: `room-types-02-generator-distribution`, `sys-09-kill-count-tasks`, `sys-10-progress-router`, `reward-02-pending-rewards`

Acceptance criteria:
- [ ] Generation is deterministic per seed and never picks a prestige CA (grid test)
- [ ] Drops/kills count only while in the chamber with an accepted trial (engine test)
- [ ] `keepProgress` true resumes after leaving; false resets (both tested)
- [ ] Completion pays the reward once, adds to `trialsDone`, repeat accept rejected
- [ ] Movement in and out of a trial room is never blocked

**Test scenarios:**
- Given team A accepts "Kill 50 Zulrah" and gets 20 kills, when A leaves and returns, then progress is 20.
- Given A has an accepted trial in chamber 1 and enters chamber 2, then accepting chamber 2 is rejected until chamber 1 is done or abandoned.
- Given teams A and B accept the same trial, then each tracks its own progress and both can earn the reward.
- Given A is under a Blood Contract, then trial kills do not count.
- Given a reload, then the trial and its progress are unchanged.
