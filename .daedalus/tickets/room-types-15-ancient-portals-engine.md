---
title: Add Ancient Portal discovery and travel
status: done
created: 2026-10-01
updated: 2026-10-16
---

**Goal:** Entering an Ancient Portal room activates it for the team, and from any active portal the team can travel to another active portal of the same labyrinth.

**Description:** Owner brief 2026-10-01 (discovery, per-team activation, destination selection, travel validation, fog/map interaction); controlled and deterministic. `docs/DUNGEON-SYSTEMS.md` §7 ancient-portal row, §5 `portals`. It differs from Random Teleport (random), Recall Stone (back to a fixed point) and Swap Stone (with a rival): no item, team's own choice, only between portals it has found.

**Functional requirements:**
- Arriving in an `ancient-portal` room (any method) adds it to `TeamState.portals` (no task; `currentRoomDone` true).
- Travel action `{ to }`: current room is an active portal of this team, `to` is another active portal in the same labyrinth, team not finished, no blocking state (Blood Contract, active encounter) — else rejected with a reason.
- Arrival: same as walking in (`arrive()`: `previousRoom`, `visited`, bait trap check, pending reward auto-resolve on leave); never into a boss room or across labyrinths; teleport edges are not used.
- Optional cost/cooldown in `rules.portals` (dev: `travelCost` none, `requireRoomDone` true).
- Portal activation is per team; other teams' activations are invisible.

**Technical notes:**
- `shared/src/game/engine.ts`: `portalTravel(board, state, to, rules)` next to `teleport()`, reusing `arrive()`.
- `server/src/game/service.ts` `portalTravelTeam` inside `withTeamStates` (`sys-03`), route `POST /api/game/portal-travel` in `server/src/game/routes.ts` (or the room action router).
- View: `TeamView.state.portals` + per-room `ancientPortal: 'active'` for active ones; destinations listed in `moves` as `{ to, portal: true }`.
- Generator guarantees 0 or ≥ 2 per labyrinth (`room-types-02`).

**Dependencies:** Blocked by: `room-types-02-generator-distribution`, `sys-03-state-transactions`

Acceptance criteria:
- [x] Entering activates; travel between two active portals moves the team (engine test)
- [x] Rejected: not on a portal, destination inactive, other labyrinth, boss room, contract/encounter active
- [x] Arrival triggers the same side effects as walking in (bait trap, `previousRoom`)
- [x] Two teams have independent activation lists (integration test)
- [x] Reload shows the same active portals

**Test scenarios:**
- Given A activated P1 and P2, when A is on P1, then A can travel to P2 and back.
- Given A activated P1 only, then travel shows "find another portal".
- Given B activated P2 and P3 and A only P1, then A cannot travel to P2.
- Given a Smoke Bomb after portal travel, then the team returns to the departure portal.

2026-10-16: done. Owner: free and unlimited (no `portals.*` rules). `shared/src/game/portals.ts` (`portalTravel`, `portalDestinations`), wake in `arrive`, old saves wake visited portals (`normalizeState`); `POST /api/game/portal-travel` through `engineAction` (settles like walking out). The Smoke Bomb scenario does not apply: a portal room has no task, so there is nothing to escape from. Tests: `shared/src/game/portals.test.ts`, `server/src/game/rooms/portals.test.ts`.
