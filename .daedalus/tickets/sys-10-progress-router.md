---
title: Route each Dink event to the right tracker
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** One function decides, per team, which tracker a drop or kill advances, so mimic fights, Blood Contracts, Trials, room tasks and CA objectives never double-count or steal each other's progress.

**Description:** Owner brief 2026-10-01 adds several things that listen to the same Dink events. `docs/DUNGEON-SYSTEMS.md` §5 (`encounter`, `contract`, `trial`, `ca`) and §8 (CA contexts) define what may progress and when; today `recordLoot` in `server/src/dink/service.ts` only calls `applyDrop`.

**Functional requirements:**
- `routeProgress(event, state, board, rules)` returns the tracker updates for one Dink event, in this order:
  1. active `encounter` (mimic fight / bait trap): counts here first; the room task waits.
  2. active `contract` (Blood Contract): counts toward the contract; NO dungeon task (room or boss) can progress while it is set.
  3. active `trial` (team is in the Trial Chamber and accepted it).
  4. current room task (effective task from `sys-08`).
- In parallel with step 4: the room's CA monster bonus (only while the team is in that room; never blocks the room).
- `COMBAT_ACHIEVEMENT` events (and `KILL_COUNT` times for `kill-time`) go to CA trackers (Hall choice, challenge doors, prestige) instead of tasks.
- One Dink unit counts for one tracker only (except the CA bonus, which is parallel by design).
- Idempotent per Dink event: replaying the same webhook (same payload hash / Dink id) changes nothing.
- Admin undo of a drop reverses exactly the tracker it advanced.

**Technical notes:**
- New `shared/src/game/progress.ts` (pure, unit tested); `server/src/dink/service.ts` `recordLoot` (and the kill path from `sys-09`) call it inside `withTeamStates`.
- `drops` rows record the tracker (`tracker` column: `room | encounter | contract | trial | ca-bonus`) so `undoDrop` in `server/src/admin/service.ts` knows what to reverse; migration.
- Idempotency key: a unique index on (event, team, dink hash) or similar; decide in the ticket.
- Trackers not built yet are no-ops behind their state field being null, so this can land before contracts/trials/CA.

**Dependencies:** Blocked by: `sys-03-state-transactions`, `sys-09-kill-count-tasks` (only the kill part; the drop routing can land first if `sys-09` is refused)

Acceptance criteria:
- [x] `progress.test.ts`: order encounter → contract → trial → room, one tracker per unit, CA bonus in parallel
- [x] `progress.test.ts`: with a contract active, a drop that fits the room task does not advance it
- [x] Dink integration test: sending the same webhook twice counts once
- [x] Admin undo test: undoing an encounter drop lowers encounter progress, not room progress
- [x] All existing Dink tests still pass

**Test scenarios:**
- Given a mimic fight wants "1x Bones" and the room task too, when 1 Bones drops, then only the fight advances.
- Given a Blood Contract for Zulrah kills and the team is in a Bones room, when Bones drop, then nothing counts (logged as ignored: contract active).
- Given a CA bonus room for corrupted-gauntlet, when the team completes the CA in that room, then the CA counts and the room task is unaffected.
- Given a drop that fits nothing, then it is ignored and the reason is logged.

**Done 2026-10-02 (drop routing; the kill path joins with `sys-09`).** `shared/src/game/progress.ts`: `routeUnit` / `routeProgress` (encounter → contract → trial → room, one tracker per unit, `effectiveTask` via `applyDrop`), `routeAchievement` (CA bonus in parallel, in-room, never bypassed, once), `trackerComplete`, `reverseUnit`; `Room.trial?: { task }` and `Room.caBonus?: { caId }` added as the minimal shapes `room-types-12` / `ca-04` fill in. `drops.tracker` (enum `drop_tracker`, default `room`) + `drops.dink_hash` (migration `0005_progress_router`). **Idempotency decision:** Dink has no event id, so the key is a sha256 of the webhook body with sorted keys; a second body with the same hash from the same team inside `rules.dink.replayWindowSeconds` (dev 120) is a retry and returns `{ ignored: 'duplicate webhook' }` — a time window rather than a unique index because two genuine identical drops minutes apart (same `killCount`-less payload) must both count. `recordLoot` routes inside the team lock and stores the tracker; the response's `counted[]` carries it; ignored reasons go to the server log. `undoDrop` reverses by tracker: room → recompute from the room's counted room drops against the effective task (was the base task); encounter / contract / trial → subtract the unit; ca-bonus → drop the mark. Live: Fishing bait ×3 at `sewers-1-2` counted, replay ignored, undo back to `{}`. Encounter / contract / trial completion follow-ups (what happens when a fight is won) belong to their tickets; `trackerComplete` tells them. Order note: `room-types-12` had written "contract → encounter"; the brief's §5 and this ticket put the encounter first — fixed there.
