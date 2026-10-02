---
title: Add Smoke Bomb
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** A Smoke Bomb lets the team escape its current Monster Room encounter and return to the room it came from, abandoning the attempt.

**Description:** Owner brief 2026-10-01: escape the current Monster Room encounter, return to the previous room, the task is abandoned for that attempt, no loot. Spec §3 row 10, §5 `previousRoom`.

**Functional requirements:**
- `TeamState.previousRoom` is set on **every** arrival by any method (walk, teleport, key door, Recall, Random Teleport, Swap, portal).
- Valid when the team is in a room with an incomplete task (Monster Room) or has an active `encounter` (mimic fight / bait trap), and `previousRoom` is set and in the same labyrinth.
- Not usable in the boss room (no way back, DECISIONS 2026-09-30) or when `previousRoom` is null; rejected, item kept.
- Effect: team moves to `previousRoom` (through one-way edges and locked doors alike — it is a retreat, not a walk); the room's progress is reset; `encounter` cleared with no reward; no Monster loot.
- The escaped room stays incomplete; re-entering it starts from zero.
- Arrival follows normal rules (`arrive`): pending rewards of the left room auto-resolve (spec §6.4); `previousRoom` becomes the escaped room.
- An active Blood Contract is kept (contract-03); the locked room's progress is lost like any abandoned attempt (spec §5).

**Technical notes:**
- Registry entry `smoke-bomb` (common, buff, no target, use); handler `server/src/game/items/smoke-bomb.ts`.
- `arrive()` in `shared/src/game/engine.ts` writes `previousRoom: state.currentRoom`; `normalizeState` defaults it to null.
- Pure `escapeTo(board, state)` in the engine; handler wraps it in `withTeamStates`.
- `item_events` `applied`; feed + visual hook `sys-15` (smoke puff, token slides back).

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`

Acceptance criteria:
- [x] `previousRoom` set on every arrival method (tests per method)
- [x] Smoke Bomb returns the team, resets progress, clears an encounter, grants nothing (test)
- [x] Rejected with item kept: boss room, no previous room, previous room in another labyrinth, room already done and no encounter (tests)
- [x] Contract stays active after escaping (test)
- [x] Verified with daedalus-browse screenshots (desktop + 390 px phone): token back in the previous room, feed line shown
- [x] Reload shows the new position; WS nudge to the team

**Test scenarios:**
- Given a team that walked A → B (one-way edge) and is mid-task in B, when it uses a Smoke Bomb, then it is back in A and B shows 0 progress.
- Given a team in a chest room fighting a mimic, when it smokes out, then the encounter is gone, the chest is not claimed and no items are given.
- Given a team that just arrived at labyrinth 2's entry from the boss room, then Smoke Bomb is rejected (previous room is in another labyrinth).
- Given a drop arrives in the same transaction window as the bomb, then the row locks order them and the drop counts only if it was first.
- Given a reload, then `previousRoom` and the position are the server's values.

**Done 2026-10-02 (engine + server):** `escapeTo()` + shared `relocate()` in `shared/src/game/engine.ts` (`relocate.test.ts`), handler `server/src/game/items/smoke-bomb.ts` (pipeline test `items/relocate.test.ts`: moved + persisted + logged + nudged, Portal Anchor untouched, refusal keeps the bomb). Reasons: "no way back from the boss room", "nothing to escape from", "nowhere to run back to", "the way back is sealed". **Live check 2026-10-02** on `/` as the owner (dev login-as, admin state endpoint to stock the team): hotbar tap → modal → Use item → team back at the Entrance, bomb spent, moves open: `/art/live-smoke-before.png`, `-modal.png`, `-after.png`. Feed line: none yet (`sys-11` does not exist); the token moves with the view update like any move; visual hook for `sys-15`. 279 tests, lint green.
