---
title: Add Clairvoyance, Cartographer's Ink and Oracle Eye
status: doing
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Three scouting items reveal hidden rooms through the fog: one room's contents, one room's exits, or several rooms' contents along a direction.

**Description:** Owner brief 2026-10-01: Clairvoyance reveals the contents/task of one chosen unrevealed room (it does not complete it); Cartographer's Ink reveals the exits/connections of one unrevealed room without contents/task; Oracle Eye reveals the contents of several rooms along a chosen direction/path. Spec §3 rows 5, 24, 29, §5 `intel`. Supersedes `clairvoyance-item` (3×3; sys-00 Q5 — propose closing it).

**Functional requirements:**
- Clairvoyance: target = one room of the current labyrinth the team has not visited and has no content intel for (board target mode, `sys-12`); reveals `kind` + content (task title/requirements, chest present, trial challenge, special kind). Never marks it visited/completed, never unlocks moves.
- Cartographer's Ink: same target rule but for exits intel; reveals the room's edges (doors with metal, one-way, challenge doors) and their other ends' positions — no kind/task/contents.
- Oracle Eye: target = a direction `N | E | S | W` from the current room (`sys-13` picker); reveals content intel for up to `rules.oracleEye.rooms` *(dev default 3)* unvisited rooms. `rules.oracleEye.mode` *(dev default 'line')*: 'line' = next grid cells in a straight line within the labyrinth shape (`inShape`); 'path' = follow walkable edges in that direction. Already-known rooms are skipped, not counted.
- Never revealed by any of them: chest contents, the mimic flag (Mimic Detector's job), the boss room behind the teleport, other teams.
- Nothing to reveal (room already known / no room in that direction) → rejected, not consumed.

**Technical notes:**
- Registry entries `clairvoyance` (rare, `target: 'room'`), `cartographers-ink` (uncommon, `target: 'room'`), `oracle-eye` (rare, `target: 'direction'`); handlers `server/src/game/items/clairvoyance.ts`, `cartographers-ink.ts`, `oracle-eye.ts`.
- Intel shape from `sys-06`: `intel[room] = { kind?, content?, exits? }`; `buildTeamView` (`shared/src/game/view.ts`) merges it: `RoomView` gets `known: 'content' | 'exits'`, `EdgeView` entries for revealed exits. `RoomView.chest` keeps `{ emptied }` only.
- Old `clairvoyance` 3×3 inventory units: `normalizeState` keeps the id (now one room) per §3.
- `item_events` `applied` with the revealed room ids (own feed only); visual hook `sys-15` (fog lifts on the revealed cells, `fog-of-war-06-revealed-rooms`).

**Dependencies:** Blocked by: `sys-06-team-intel`, `sys-12-board-target-mode`, `sys-13-pickers`

Acceptance criteria:
- [ ] Clairvoyance shows kind + task of one room, not visited, not completed; chest contents and mimic flag absent from the view (test)
- [ ] Ink shows exits only; no kind/task in the view (test)
- [ ] Oracle Eye reveals ≤ rooms count in both modes, skipping known rooms; count/mode from rules (tests)
- [ ] Invalid/no-op targets rejected before consume (tests)
- [ ] Target mode + revealed fog verified with daedalus-browse screenshots (desktop + 390 px phone)
- [ ] Intel persists over reload; nothing in other teams' views

**Test scenarios:**
- Given a mimic chest room is clairvoyed, then the view says "chest" exactly as a normal chest.
- Given Ink on a room with a bronze door to the vault, then the door and vault position show, the vault kind does not.
- Given Oracle Eye East with the labyrinth edge after 2 cells, then 2 rooms are revealed and the eye is consumed.
- Given every room East is already visited, then rejected and kept.
- Given the team later walks into a clairvoyed room, then the task still needs to be done.
