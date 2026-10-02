---
title: Add Boss Locator, Dungeon Compass and Ancient Compass
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Three locator items give the team knowledge of where the boss teleport or the nearest unexplored Special Room is.

**Description:** Owner brief 2026-10-01: Boss Locator reveals the boss teleport/location; Dungeon Compass says which cardinal direction leads closer to the boss, never the exact location; Ancient Compass gives the exact location of the nearest unexplored Special Room. Spec §3 rows 2, 22, 14, §1 (boss location = the labyrinth's `teleport` room), §5 `intel`.

**Functional requirements:**
- All three: no target, current labyrinth only, not usable in the boss room; if there is nothing to reveal they are rejected and **not consumed**.
- Boss Locator: adds intel `{ room: teleportRoom, kind: 'teleport' }` — the room shows on the board as the teleport through fog (kind only, no exits/contents); rejected if the team already knows/visited it.
- Dungeon Compass: one hint `N | E | S | W`. `rules.dungeonCompass.mode` *(dev default 'path')*: 'path' = direction of the first step on the shortest keyless walkable path from the current room to the teleport room; 'straight' = dominant grid axis towards it (tie → the path step). Never reveals the room itself; rejected when standing in the teleport room.
- Ancient Compass: nearest Special Room (kinds from `rooms.specialPool`, room-types-01) the team has not visited, by walking distance (keyless + opened doors; tie → lower room id); reveals its location and kind as intel. Rejected when none is left.
- Hints are a snapshot: stored with the room they were taken from; the view shows "Compass (from <room>): East".

**Technical notes:**
- Registry entries `boss-locator` (legendary, stealable false), `dungeon-compass` (uncommon), `ancient-compass` (legendary); handlers `server/src/game/items/boss-locator.ts`, `dungeon-compass.ts`, `ancient-compass.ts`.
- Pure helpers in `shared/src/game/`: `shortestPath(board, from, to, {doors})` (BFS over `exits`, honouring `oneWay`, skipping teleport edges and unopened doors), `compassHint`, `nearestUnvisited(kinds)`.
- Intel via `sys-06` (`TeamState.intel` kind entries + `hints`); `buildTeamView` in `shared/src/game/view.ts` adds intel rooms to the visible set as "known, not visited".
- `item_events` `applied`; visual hook `sys-15` (ping on the revealed room, arrow on the hero for the compass).

**Dependencies:** Blocked by: `sys-06-team-intel`, `room-types-01-kinds-and-view`

Acceptance criteria:
- [x] Boss Locator reveals only the teleport room's kind/position; rejected (kept) when already known (test)
- [x] Compass 'path' and 'straight' modes give the expected direction on fixture boards, incl. one-way edges and locked shortcuts (tests)
- [x] Ancient Compass picks the nearest unvisited special room by walking distance; none left → kept (tests)
- [x] Revealed rooms/hints survive reload and are only in this team's view (test)
- [x] Hint text + the marked portal room verified live with daedalus-browse (desktop + 390 px phone: `/art/live-locator-hints.png`, `/art/live-locator-portal.png`, `/art/live-locator-phone.png`); the board ping / hero arrow is `sys-15`

**Test scenarios:**
- Given the straight-line direction is East but the maze path starts North, then 'path' says North and 'straight' says East.
- Given the shortest path uses a locked door the team did not open, then the compass ignores that door.
- Given two special rooms at equal walking distance, then the lower id wins every time (deterministic).
- Given a team in labyrinth 2, then all three look only at labyrinth 2.
- Given another team holds the same intel, then nothing leaks between teams.

**Done 2026-10-02.** Pure helpers in `shared/src/game/locate.ts` (`walkFrom`, `shortestPath`, `stepDirection`, `straightDirection`, `teleportRoomOf`, `compassHint`, `nearestUnvisited`, and the three rules `useBossLocator` / `useDungeonCompass` / `useAncientCompass`), handlers in `server/src/game/items/{boss-locator,dungeon-compass,ancient-compass}.ts`, hint line ("Hints: …", newest first, last three) in `client/src/game/TextBoard.tsx`. Tests: `shared/src/game/locate.test.ts` (grid fixture with a one-way tunnel, a locked shortcut and a teleport edge; all five scenarios), `server/src/game/items/locators.test.ts` (pipeline: persisted intel + hint, no leak to a second team, refusals keep the item). Live as the owner: Boss Locator marked `sewers-5-4`, the compass said East, the Ancient Compass was refused (the placeholder board has no special rooms yet — it starts working with `room-types-01`). Refusal reasons: 'no way back from the boss room', 'you already know the way', 'you are standing in the portal room', 'this labyrinth has no portal to find', 'the needle only spins here', 'nothing left to find in this labyrinth'.
