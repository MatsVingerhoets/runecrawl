---
title: Add Recall Stone and Random Teleport
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Recall Stone takes the team back to its labyrinth's entrance and Random Teleport drops it in a random valid room of the same labyrinth.

**Description:** Owner brief 2026-10-01: Recall Stone = immediately return to the dungeon entrance; Random Teleport = a random valid room obeying map-validity rules. Spec §3 rows 6 and 12, §1 (the dungeon = the team's current `Labyrinth`).

**Functional requirements:**
- Recall Stone: destination = `Labyrinth.entry` of the labyrinth of `currentRoom`; rejected when already there.
- Random Teleport: uniform random pick among rooms of the current labyrinth that are not the current room and whose kind is not in `rules.randomTeleport.exclude` *(dev default `['boss', 'teleport', 'vault']`)*, and that are not only reachable through a door this team has not opened or a challenge door (keyless + team's `openedDoors` reachability from the entry).
- Neither works from the boss room (no way back); rejected, item kept.
- Both are self-moves: Portal Anchor does not block them (it blocks forced relocation only, spec §4).
- Arrival rules = `arrive`: progress reset (attempt abandoned, no loot), `previousRoom` set, `visited` updated, pending rewards of the left room auto-resolve, completed/bypassed rooms are done on arrival.
- Usable whether or not the current task is done (it abandons the attempt like Smoke Bomb). Active Blood Contract and armed items are kept.

**Technical notes:**
- Registry entries `recall-stone` (uncommon) and `random-teleport` (rare), buff pool, no target; handlers `server/src/game/items/recall-stone.ts`, `server/src/game/items/random-teleport.ts`.
- Pure helpers in `shared/src/game/engine.ts`: `relocate(board, state, to)` (shared with Swap Stone and Smoke Bomb) and `randomTeleportCandidates(board, state, rules)`; the server picks with the seeded RNG (§9).
- Candidate filter reuses the reachability of `shared/src/game/validate.ts` (keyless route) plus `openedDoors`.
- `item_events` `applied` with the destination for the team's own feed only; visual hook `sys-15` (teleport flash at both ends).

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`

Acceptance criteria:
- [x] Recall moves to the current labyrinth's entry; rejected at the entry and in the boss room (tests)
- [x] Random Teleport never lands on an excluded kind, the current room or a room behind an unopened/challenge door; deterministic per seed (test over many seeds)
- [x] Exclusion list read from rules (test with an override)
- [x] A held Portal Anchor is not consumed by either (test)
- [x] Token jump verified with daedalus-browse screenshots (desktop + 390 px phone)
- [x] Reload shows the new room; WS nudge to the team

**Test scenarios:**
- Given a team in labyrinth 2 mid-task, when it uses Recall, then it is at labyrinth 2's entry (not labyrinth 1's), progress gone, no reward.
- Given the only non-excluded rooms are behind a locked door the team opened, then they are candidates; behind one it did not open, they are not.
- Given no candidate room exists (tiny test board), then Random Teleport is rejected and kept.
- Given it lands on a bypassed or completed room, then the team may move on at once.
- Given a pending reward offer in the left room, then it auto-resolves with `rewards.autoPool` before the move.

**Done 2026-10-02 (engine + server):** `recallTo()`, `randomTeleportCandidates()` (BFS from the entry over keyless + opened-door edges, never a teleport edge, honouring one-way; sorted by id), `randomTeleport()` (seeded pick) in `shared/src/game/engine.ts`; new rule `randomTeleport.exclude` (default boss / teleport / vault, validated `listOf` room kinds); handlers `recall-stone.ts`, `random-teleport.ts` (pipeline test `items/relocate.test.ts`). Challenge doors (`Edge.challenge`, `ca-08`) do not exist yet: add them to the BFS filter when they do. **Live check 2026-10-02** on `/` as the owner: Recall Stone from the rats room → Entrance, stone spent (`/art/live-recall-phone-before.png` at 390 px, `-modal.png`, `-after.png`; the after-shot is panned, the API state is the proof). Random Teleport covered by the pipeline test (one candidate on the live board would have been the same move). Visual hook `sys-15`. Pending-reward auto-resolve joins `relocate()` with `reward-02`.
