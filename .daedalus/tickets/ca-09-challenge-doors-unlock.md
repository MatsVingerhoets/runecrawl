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
- Render: closed gate art from `gate-kit-01` plus a CA marker while sealed; open gate (`gate-kit-02`) once unlocked; a short open animation the first time the team sees it open.
- Optional extra reward on unlock only via `rewardOverride` (`ca-02`); default is the shortcut itself.

**Technical notes:**
- `availableMoves` in `shared/src/game/engine.ts`: `edge.challenge && !state.ca.doors.includes(edgeKey(...))` → `'challenge'`.
- Router handler in `sys-10` via `ca-03`; discovery from the team's visible set (`visibleRooms` in `shared/src/game/view.ts`) or `TeamState.intel` (`sys-06`).
- Client: `mazeLayout` (`client/src/game/mazeLayout.ts`) sets `RoomSpec.gates` from challenge edges (state per team); marker sprite through the content kit, one part at a time for owner approval; animation alongside `sys-15-item-effect-visuals`.

**Dependencies:** Blocked by: `ca-08-challenge-doors-map`, `ca-03-detection`, `gate-kit-02-open-gates`

Acceptance criteria:
- [ ] Engine test: completion after discovery opens the door for team A only; team B still blocked
- [ ] With `requireDiscovery` true, a completion before discovery opens nothing; a later completion after discovery does (if the CA is repeatable)
- [ ] Compass/route hints use the door only for the unlocking team (test)
- [ ] Sealed door shows the gate + CA marker and info card; unlocked shows the open gate with the one-time animation; reload shows it open without replaying
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone), console clean

**Test scenarios:**
- Given a non-repeatable `ca-unlock` CA completed before the door was discovered, then the card explains it cannot reopen and suggests manual proof (one-time caveat).
- Given two doors with the same CA in one labyrinth, both discovered, then one completion opens both.
- Given an admin undoes the completion, then the door re-closes only if the team is not standing beyond it mid-route (state stays consistent).
- Given the team reloads after unlocking, then the door is open and no animation replays.
