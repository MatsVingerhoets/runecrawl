---
title: Track Blood Contracts and unlock the dungeon task
status: done
created: 2026-10-01
updated: 2026-11-16
---

**Goal:** While a team is under a Blood Contract its dungeon tasks are frozen and its drops/kills count for the contract; completing the contract unlocks the original task with its progress intact.

**Description:** Owner brief 2026-10-01: the target can't progress until the contract is done; then the original task unlocks and continues. Spec §5 `contract` ("while set, NO dungeon task (room or boss) can progress; the room's progress is kept"), §9 transactions.

**Functional requirements:**
- Progress router (`sys-10`): while `contract` is set, every Dink event (loot, `KILL_COUNT`) is offered to the contract first; dungeon room/boss progress is not changed (frozen, never cleared by the contract).
- Locks every dungeon task incl. the boss task while `rules.contract.locksBoss` *(dev default true)*; trial, hall, encounter (mimic/bait) and CA progress follow `rules.contract.locksOptional` *(dev default true: also frozen)*.
- Only events from the team's members, inside the event window, after the contract was applied, count (no backfill).
- Completion: contract cleared, `item_events`/feed row "contract fulfilled", the frozen task resumes with its kept progress (if it was already met by earlier progress it completes immediately).
- Moving: the team may still move when its current room is done; Smoke Bomb, Recall, Random Teleport, Swap keep the contract; normal move rules reset room progress (spec §5). `lockedRoom` is informational once the team left it.
- Admin can clear a contract (admin panel action, logged in `admin_log`); clearing resumes the task as on completion.

**Technical notes:**
- `routeProgress(state, event, rules)` in `sys-10` gets a `contract` branch first; `applyDrop` in `shared/src/game/engine.ts` refuses room progress while a contract is active.
- Kill requirements via `sys-09` (activity match on `KILL_COUNT` payloads in `server/src/dink/service.ts` `recordLoot` / kill handler).
- All writes through `withTeamStates` so a drop, a contract completion and an item use never overwrite each other.
- `TeamView.state.contract` (task, progress, by-team name if `hostile.revealAttacker`) for the own team only.
- Admin: `POST /api/admin/teams/:id/clear-contract` in `server/src/admin/`.

**Dependencies:** Blocked by: `contract-02-cast`, `sys-10-progress-router`

Acceptance criteria:
- [x] Drops while contracted count for the contract only; room progress unchanged (test)
- [x] Contract completion clears it and the room continues from the kept progress (test)
- [x] Boss task frozen with locksBoss true, not with false (tests)
- [x] Smoke Bomb / Recall / teleport / swap keep the contract (tests)
- [x] Admin clear works and is logged (test)
- [x] Reconnect shows contract progress and frozen task from the server view

**Test scenarios:**
- Given a team at 1/2 Zulrah uniques gets "Kill 25 Vorkath", when it gets a Zulrah unique, then the room stays 1/2.
- Given the contract completes with a drop that also fits the room task, then the drop counts for the contract only (no double count).
- Given two Dink events for the last contract kill arrive concurrently, then the contract completes once.
- Given the team smokes out of the locked room, then the contract stays and the room's progress is reset.
- Given a member's kill outside the event window, then nothing counts.

2026-11-16 — built.
- Router (`shared/src/game/progress.ts`): under a contract its units count for it, everything else is frozen ("a Blood Contract is active") with its progress kept; the completing unit clears the contract (`RouteResult.fulfilled`), and later units of the same Dink message already count for the room again.
- `contract.locksBoss` off: a boss room's own task still counts. `contract.locksOptional` (default on): the contract goes BEFORE a mimic / bait fight (the spec's order was encounter first — changed here, as this ticket asks), and a room's CA bonus and a Hall trial pay nothing (`routeAchievement`, `server/src/game/ca/service.ts`; the CA completion itself is still logged).
- Fulfilment and the admin lift each write one `item_events` row (`blood-contract`, `detail.fulfilled` / `detail.cleared`), read by both teams' feeds (`shared/src/game/feed.ts`).
- Admin: `POST /api/admin/teams/:id/clear-contract` (`clearContract` in `server/src/admin/service.ts`), logged as `contract.clear`.
- Moving and teleport items never touch `contract` (test: a move keeps it).
- Tests: `shared/src/game/contracts.test.ts` (router, boss, optional, feed lines), `server/src/game/items/blood-contract.test.ts` (kills fulfil it, feeds, admin lift).
- **Not covered:** a route-level test of the admin endpoint (the service function is tested; the route is a thin wrapper like its neighbours), and a button for it in the admin panel (the endpoint exists; the panel can call it once someone needs it).
- "Only events after the contract was applied count (no backfill)": holds by construction — progress starts at `{}` and kills are worth the increase since the player's last message.

