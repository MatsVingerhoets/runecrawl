---
title: Add Clairvoyance, Cartographer's Ink and Oracle Eye
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Three scouting items reveal hidden rooms through the fog: one room's contents, one room's exits, or several rooms' contents along a direction.

**Description:** Owner brief 2026-10-01: Clairvoyance reveals the contents/task of one chosen unrevealed room (it does not complete it); Cartographer's Ink reveals the exits/connections of one unrevealed room without contents/task; Oracle Eye reveals the contents of several rooms along a chosen direction/path. Spec §3 rows 5, 24, 29, §5 `intel`. Supersedes `clairvoyance-item` (3×3; sys-00 Q5 — propose closing it).

**Functional requirements:**
- Clairvoyance: target = one room of the current labyrinth the team has not visited and has no content intel for — **including cells still under the mist** (owner 2026-10-02; board target mode, `sys-12`, sends the grid position for a cell without a known room); reveals `kind` + content (task title/requirements, chest present, trial challenge, special kind). Never marks it visited/completed, never unlocks moves.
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
- [x] Clairvoyance shows kind + task of one room, not visited, not completed; chest contents and mimic flag absent from the view (test)
- [x] Ink shows exits only; no kind/task in the view (test)
- [x] Oracle Eye reveals ≤ rooms count in both modes ('line' / 'corridor' — the rule names), skipping known rooms; count/mode from rules (tests)
- [x] Invalid/no-op targets rejected before consume (tests)
- [x] Target mode (`sys-12` captures) + the direction step and the revealed rooms verified live (`/art/oracle-eye-direction-step.png`, `/art/oracle-eye-direction-phone.png`, `/art/oracle-eye-confirm.png`, `/art/oracle-eye-revealed.png`)
- [x] Intel persists over reload; nothing in other teams' views (pipeline tests read the row back; intel is per team by construction, sys-06)

**Test scenarios:**
- Given a mimic chest room is clairvoyed, then the view says "chest" exactly as a normal chest.
- Given Ink on a room with a bronze door to the vault, then the door and vault position show, the vault kind does not.
- Given Oracle Eye East with the labyrinth edge after 2 cells, then 2 rooms are revealed and the eye is consumed.
- Given every room East is already visited, then rejected and kept.
- Given the team later walks into a clairvoyed room, then the task still needs to be done.
**Done 2026-10-02.** Rules in `shared/src/game/scout.ts`: `useClairvoyance` (`revealContent`; refused 'you do not know that room' / 'you have been there already' / 'you already know what is there'), `useCartographersInk` (`revealExits`; 'you already know its exits'), `oracleRooms` + `useOracleEye` ('line' = next grid positions while `inShape`, the boss room sits outside the grid; 'corridor' = follow the exit that leaves in that direction, through doors, one-way honoured, never a teleport; visited / content-known rooms skipped and not counted; 'nothing to see that way'). Handlers `server/src/game/items/{clairvoyance,cartographers-ink,oracle-eye}.ts`. Client: Clairvoyance and Ink go through the board picker (`sys-12`, filters in `validTargets`); Oracle Eye opens the **direction step inside the item modal** (`hotbarAction` → `pick-direction`, `directionChoices()` enables a direction when a room position lies that way by the grid shape; the pick is confirmed in the modal: "Use the Oracle Eye towards the east?") — the first `sys-13` picker. Tests: `shared/src/game/scout.test.ts` (masked 4×2 grid with a door, a one-way tunnel and a mimic chest), `server/src/game/items/scouting.test.ts`, `hotbarUse.test.ts`, `itemModal.test.ts`. Live as the owner: Oracle Eye east from `sewers-1-2` revealed `sewers-1-4/5/6` (the visited `sewers-1-3` skipped). Note: a scouted task room shows the SCOUTED veil but no enemy sprite yet — only `enemy_skeleton_01` exists (rats, ghouls, giants, slimes, zombies wait for the icon/sprite track), exactly as visited task rooms look today. Closes the old `clairvoyance-item` idea (3×3) per sys-00 Q5.
**Changed 2026-10-02 (owner: "clairvoyance should also work on rooms where the mist still is over").** Clairvoyance and Ink now target any unexplored cell of the labyrinth: the client lists every in-shape grid position without a known room as `pos:<labyrinth>:<x>,<y>` (`mistCells()` in `hotbarUse.ts`), the board outlines those cells over the mist and gives them an invisible hit box (no dark wash on mist), the modal asks "Use the Clairvoyance on a room still in the mist?", and the request carries `target.cell = { labyrinth, x, y }`; the server resolves the room (`roomAt`, boss room excluded — 'there is no room there'). The old 'you do not know that room' refusal is gone for these two (Footprints keeps it). Captures: `/art/clairvoyance-mist-targets.png`, `/art/clairvoyance-mist-confirm.png`, `/art/clairvoyance-mist-revealed.png` (live: `sewers-2-0` revealed from the mist).
