---
title: Add Tracking Rune, Footprints and Treasure Map
status: todo
created: 2026-10-01
updated: 2026-10-01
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
- [ ] Rune snapshot holds every other team's room at use time and does not update afterwards (test)
- [ ] Footprints answers passed/completed correctly; team names only when nameTeams true (tests)
- [ ] Treasure Map never points at an opened chest; prefers unknown chests; none → kept (tests)
- [ ] No rival inventory/progress/state beyond the snapshot facts in the response or view (test)
- [ ] Ghost tokens, footprint result and map mark verified with daedalus-browse screenshots (desktop + 390 px phone)
- [ ] Persisted over reload; nudge only the user's team

**Test scenarios:**
- Given rivals 'in-sight' and a rival moves after the rune, then the ghost stays at the old room and the live token is hidden.
- Given Footprints on a room a rival bypassed with a Cloak, then passed true, completed false.
- Given the chest the map points at is opened by a rival afterwards, then the mark shows "emptied" from the normal chest view.
- Given the only unopened chest is a known one, then the map picks it.
- Given a team in labyrinth 1, then the rune also lists teams in labyrinth 2.
