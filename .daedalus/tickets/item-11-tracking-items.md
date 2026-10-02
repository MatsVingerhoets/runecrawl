---
title: Add Tracking Rune, Footprints and Treasure Map
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Three tracking items reveal where rivals are, where they have been, and where an unopened chest is.

**Description:** Owner brief 2026-10-01: Tracking Rune reveals the current positions of all other teams; Footprints: choose a room, reveal whether another team passed through or completed it; Treasure Map reveals the location of one unopened chest. Spec §3 rows 13, 16, 28, §5 `intel.sightings` / `footprints`, §12 Q1.

**Functional requirements:**
- Tracking Rune: no target; snapshot `{ teamId, room, at }` of every other team of the event (all labyrinths); shown as ghost tokens with "seen <time>" until the next rune replaces it. Only meaningful with `rules.visibility.rivals` 'in-sight' (`sys-07`); with 'always' it is still usable but the rulebook says it adds nothing. Not hostile: no Shield/Mirror, the tracked teams are not told.
- Footprints: target = one room of the current labyrinth (`sys-12` target mode, any room the team knows); answers `passed: boolean`, `completed: boolean` from other teams' `visited` / `completed`; with `rules.footprints.nameTeams` *(dev default false)* also the team names. Result persisted as intel; reused room → rejected, kept.
- Treasure Map: no target; picks one chest room in the current labyrinth not yet opened by anyone (`chest_openings`), preferring chests the team does not know about, then by walking distance (tie → lower id); reveals position + "chest" (never contents or mimic flag). None left → rejected, kept.

**Technical notes:**
- Registry entries `tracking-rune` (rare, sabotage pool, not hostile), `footprints` (common, `target: 'room'`), `treasure-map` (rare); handlers `server/src/game/items/tracking-rune.ts`, `footprints.ts`, `treasure-map.ts`.
- These handlers read other teams' `team_state` rows: read inside the same `withTeamStates` transaction (shared lock not needed, plain select) and copy only the needed facts into the user's `intel`; nothing else from the rivals reaches the view.
- `sightings` / `footprints` live in `TeamState.intel` (`sys-06`); `TeamView` renders sightings separately from live `TeamToken`s (`server/src/game/service.ts` `teamTokens` stays filtered by `sys-07`).
- `item_events` `applied`; visual hook `sys-15` (rune pulse, footprint trail, map X on the chest room).

**Dependencies:** Blocked by: `sys-06-team-intel`, `sys-07-rival-visibility`, `sys-12-board-target-mode`

Acceptance criteria:
- [x] Rune snapshot holds every other team's room at use time and does not update afterwards (test)
- [x] Footprints answers passed/completed correctly; team names only when nameTeams true (tests)
- [x] Treasure Map never points at an opened chest; prefers unknown chests; none → kept (tests)
- [x] No rival inventory/progress/state beyond the snapshot facts in the response or view (test)
- [x] Ghost tokens (`sys-07` captures), the map mark (`/art/live-treasure-map.png`) and the Footprints flow (`/art/target-mode-confirm.png`, hint line) verified live
- [x] Persisted over reload; nudge only the user's team (pipeline tests read the row back)

**Test scenarios:**
- Given rivals 'in-sight' and a rival moves after the rune, then the ghost stays at the old room and the live token is hidden.
- Given Footprints on a room a rival bypassed with a Cloak, then passed true, completed false.
- Given the chest the map points at is opened by a rival afterwards, then the mark shows "emptied" from the normal chest view.
- Given the only unopened chest is a known one, then the map picks it.
- Given a team in labyrinth 1, then the rune also lists teams in labyrinth 2.

**2026-10-02 — Tracking Rune + Treasure Map done; Footprints waits for `sys-12`.** `server/src/game/items/tracking-rune.ts` (reads every team's row inside the use's transaction via `allTeamTokens(tx, …)`, copies only team id + room + time into `sightings`; refused 'no rival team to track' when alone) and `treasure-map.ts` (chests of the current labyrinth not in `chest_openings`; prefers chests outside the team's `knownRooms` set, then nearest by `walkFrom` distance, unreachable last, lower id on a tie; `revealKind` + hint "Treasure Map: an unopened chest is marked on your map."; refused 'no unopened chest left in this labyrinth' / 'no way back from the boss room'). Tests `server/src/game/items/tracking.test.ts`, ghost flow in `routes.test.ts`. Live as the owner: the rune was refused (one team in the dev event) and kept; the map marked `sewers-0-2`. **Next for this ticket:** Footprints after `sys-12` (board target mode) — `recordFootprints` already exists in `shared/src/game/intel.ts`.

**Footprints done 2026-10-02 (ticket complete).** `server/src/game/items/footprints.ts`: target room must be in the current labyrinth and in the team's `knownRooms`, one answer per room ('you already checked that room'); reads every rival's state inside the transaction (`allTeamStates`), copies only `passed` (visited, Cloak passes included) / `completed` (+ names with `rules.footprints.nameTeams`); `recordFootprints` + a hint "Footprints (<room>): no rival has been there." / "rivals passed through, none completed it." / "a rival team completed it." Picked on the board through `sys-12`. Tests in `tracking.test.ts`. Live as the owner: Cave slimes → "no rival has been there" (one team in the dev event).
