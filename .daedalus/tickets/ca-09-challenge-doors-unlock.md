---
title: Unlock Challenge Doors per team
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** Completing a discovered Challenge Door's CA opens that door permanently for the completing team only, on the board, in movement and in every route helper.

**Description:** Owner brief 2026-10-01: completed → the door opens permanently for that team; ignoring or failing keeps the normal route. `docs/DUNGEON-SYSTEMS.md` §8 Contexts (Challenge Door, `ca.doors.requireDiscovery`), §5 `ca.doors`.

**Functional requirements:**
- `TeamState.ca.doors: string[]` (edge keys via `edgeKey`); a completion of the door's CA by any team member unlocks every matching door the team has discovered.
- `rules.ca.doors.requireDiscovery` (dev true): the door must have been visible to the team before the completion; completions before discovery do not retro-open it (`false` → opens on completion anywhere).
- Unlock → `availableMoves` no longer blocks it for that team; other teams still see it sealed.
- Route helpers (Dungeon/Ancient Compass hints, Random Teleport, Recall Stone, Boss Locator paths) treat the door as open only for the unlocking team.
- Door info card on tap/hover: CA name, OSRS activity, dungeon tier, expected time, one-time-unlock hint, state (sealed / open for your team).
- Render: the crimson Challenge barrier (crossed swords, `barrier.ts` kind `challenge`, already built and approved) on the sealed corridor; it dissolves once when the team unlocks it and shows nothing after — reuse `drawBarrier` / `nextBarrierState` from barrier-04 (map `edge.challenge` → `'challenge'`, open = unlocked for this team).
- Optional extra reward on unlock only via `rewardOverride` (`ca-02`); default is the shortcut itself.

**Technical notes:**
- `availableMoves` in `shared/src/game/engine.ts`: `edge.challenge && !state.ca.doors.includes(edgeKey(...))` → `'challenge'`.
- Router handler in `sys-10` via `ca-03`; discovery from the team's visible set (`visibleRooms` in `shared/src/game/view.ts`) or `TeamState.intel` (`sys-06`).
- Client: the view's edge carries `challenge` + its per-team open state; `PixiBoard.tsx` `drawBarrier` picks kind `challenge` for it (the old `RoomSpec.gates` path is retired).

**Dependencies:** Blocked by: `ca-08-challenge-doors-map`, `ca-03-detection` (the art is done: barrier-02)

Acceptance criteria:
- [ ] Engine test: completion after discovery opens the door for team A only; team B still blocked
- [ ] With `requireDiscovery` true, a completion before discovery opens nothing; a later completion after discovery does (if the CA is repeatable)
- [ ] Compass/route hints use the door only for the unlocking team (test)
- [ ] Sealed door shows the crimson barrier and the info card; unlocking plays the dissolve once; reload shows the corridor open without replaying
- [ ] Verified with daedalus-browse screenshots (desktop 1280 + 1920 × 950), console clean

**Test scenarios:**
- Given a non-repeatable `ca-unlock` CA completed before the door was discovered, then the card explains it cannot reopen and suggests manual proof (one-time caveat).
- Given two doors with the same CA in one labyrinth, both discovered, then one completion opens both.
- Given an admin undoes the completion, then the door re-closes only if the team is not standing beyond it mid-route (state stays consistent).
- Given the team reloads after unlocking, then the door is open and no animation replays.
