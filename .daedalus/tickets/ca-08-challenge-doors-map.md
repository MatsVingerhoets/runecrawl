---
title: Place Challenge Doors on shortcut edges
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** A few shortcut edges per labyrinth are sealed by a Combat Achievement, placed so the dungeon is always completable with every Challenge Door closed.

**Description:** Owner brief 2026-10-01: rare shortcuts or secret routes blocked by a CA; ignoring or failing must keep the normal route and never make the dungeon impossible. `docs/DUNGEON-SYSTEMS.md` §7 (challenge doors are an edge property), §8 Contexts (Challenge Door).

**Functional requirements:**
- `Edge.challenge = { caId }`; `rules.ca.doors.perLabyrinth` (dev 1), CA picked from enabled CAs with context `challenge-door`, deterministic per seed.
- Only on extra edges: a loop opening or a closed wall turned shortcut; never a bridge of the keyless route, never on a key door, teleport or one-way edge, never adjacent to the start in a way that seals it.
- `availableMoves` reports `blocked: 'challenge'` with `challenge: caId` until the team has unlocked it (`ca-09`); `move` refuses it.
- `validateBoard`: every room still reaches its labyrinth's teleport with all key doors AND all challenge doors closed (extend the keyless reachability check).
- Fog: a challenge door is seen like other doors (visible once either side is visible); its CA is shown only when seen.
- No soft-lock via items: Swap Stone / Random Teleport targets stay valid because every room keeps a closed-door route.

**Technical notes:**
- Type in `shared/src/game/types.ts`; `MoveOption.blocked` union in `shared/src/game/engine.ts` gains `'challenge'`.
- Placement in `server/src/game/boards/grid.ts` after the loop and door passes: pick candidates by step gain (like the key-door pass), test each with a removal/BFS check, then mark; coordinate with `room-types-02-generator-distribution` (vaults, halls).
- Reachability in `shared/src/game/validate.ts` `validateBoard` treats `challenge` like `door`.
- View: `buildTeamView` (`shared/src/game/view.ts`) passes `challenge` for visible edges; render handled in `ca-09`.

**Dependencies:** Blocked by: `ca-01-registry`, `room-types-02-generator-distribution`

Acceptance criteria:
- [ ] Property test over 500 seeds × shapes (7×7, 6×8, 10×5): `validateBoard` passes with every challenge door closed
- [ ] No challenge door is a bridge (removing it keeps the labyrinth connected without key doors)
- [ ] `perLabyrinth: 0` → none; same seed → same doors
- [ ] `availableMoves` returns `blocked: 'challenge'` for a sealed edge; `move` returns that reason
- [ ] View test: an unseen challenge door's CA does not leak

**Test scenarios:**
- Given a labyrinth with no valid candidate edge, then it gets no challenge door and generation still succeeds.
- Given an event that disables every `challenge-door` CA, then no doors are placed.
- Given a team teleported by Random Teleport onto one end of a sealed challenge door, then it can still walk to the teleport room.
- Given a challenge door next to a key door, then each keeps its own lock (no edge carries both).
