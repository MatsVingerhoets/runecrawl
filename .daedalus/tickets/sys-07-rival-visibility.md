---
title: Make rival team positions follow a visibility rule
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Rival team tokens are shown according to `rules.visibility.rivals`, so Tracking Rune sightings mean something when rivals are hidden.

**Description:** Owner brief 2026-10-01 includes Tracking Rune (snapshot of rival positions). `PROJECT.md` currently says everyone sees every token, which makes that item useless. `docs/DUNGEON-SYSTEMS.md` §12 Q1 proposes `'in-sight'`; the answer from `sys-00-spec-signoff` sets the dev default.

**Functional requirements:**
- `rules.visibility.rivals`: `'always'` (today's board) or `'in-sight'` (a rival token shows only when it stands in a room the viewer can currently see: visited or fog-adjacent per `visibleRooms`).
- Own team always visible. Finished state and the scoreboard stats (`roomsVisited`, `finished`) stay public in both modes unless the owner decides otherwise in `sys-00`.
- Tracking Rune sightings (`intel.sightings`, `sys-06`) are drawn as last-seen ghost markers (team colour, faded, "seen <time> ago" on hover/tap) where no live token is shown.
- A ghost disappears when the live token becomes visible again or a newer sighting replaces it.
- Admin reveal (`?reveal=1`) still shows every token.
- WS: a move by a hidden rival still nudges, but the payload never contains its room.

**Technical notes:**
- `server/src/game/service.ts` `teamTokens(db, eventId)` → takes the viewer team + rules and filters; it is the only place positions leave the server. Check `server/src/ws.ts` `LiveMessage` does not carry positions.
- `TeamToken` in `shared/src/game/view.ts` gains optional `ghost?: { at: string }`; filter logic as a pure function `visibleTokens(board, viewerState, tokens, rules)` in `shared/`.
- `PixiBoard.tsx`: token drawing (hero sprite + name plate) gets a faded ghost variant; reuse the existing plate, no new art without the owner (one part at a time).
- Update `PROJECT.md` sentence in the same commit if the owner chose `'in-sight'`.

**Dependencies:** Blocked by: `sys-06-team-intel`, `sys-00-spec-signoff`

Acceptance criteria:
- [x] `visibleTokens` unit tests for both modes, including rivals on fog-adjacent rooms and in the boss room
- [x] `routes.test.ts`: with `'in-sight'`, `GET /api/game` for team A contains no room id for a rival standing out of sight
- [x] Ghost marker shown from a sighting and removed when the live token is visible again (client test or preview scene)
- [x] Admin reveal shows all tokens in both modes
- [x] Verified with daedalus-browse screenshots (desktop + 390 px phone): live rival, ghost rival, hidden rival

**Test scenarios:**
- Given `'always'`, when team A loads the board, then every token is shown exactly as today.
- Given `'in-sight'` and team B two rooms away in fog, then A sees no B token and no B position in the payload.
- Given A used Tracking Rune, then A sees B's ghost at the snapshot room, while B moves on without A seeing it.
- Given B walks into a room adjacent to A's visited room, then A sees B live and the ghost goes away.

2026-10-01 owner: rival tokens show only in rooms the viewing team can see — ship `in-sight` as the default (not just an option).

**Done 2026-10-02.** `visibleTokens(board, viewer, viewerTeamId, tokens, rules, revealAll)` in `shared/src/game/tokens.ts`: own team always; 'in-sight' keeps a rival's room only when it stands in the viewer's fog set (`visibleRooms`), otherwise `room: ''` with the public stats; a Tracking Rune sighting stands in as `ghost: { at }` at the room it was seen in (a sighting also makes that room a known bare position in `knownRooms`), never when the live token shows. `teamTokens(db, ctx, revealAll)` in `server/src/game/service.ts` is the only exit for positions (`allTeamTokens` is the raw list for the server/admin); every game route passes the viewer. WS payloads never carried rooms (`LiveMessage` = type/eventId/teams/userId). Client: `PixiBoard` draws a ghost as the hero at 50 % alpha with a 55 % plate "<name> · seen 12m ago" (`client/src/game/ago.ts`); `TextBoard` says "— seen 12m ago" / "— out of sight". Tests: `shared/src/game/tokens.test.ts`, `routes.test.ts` (hidden rival → no room id in the payload, public stats kept; rune ghost stays while the rival moves on out of sight; walks into sight → live token, no ghost), `client/src/game/ago.test.ts`. Captures: `/art/ghost-token-scene.png`, `/art/ghost-token-zoom.png`, `/art/ghost-token-phone.png` (`/preview?scene=intel`: Green live, Blue a 12-minute-old ghost). Live: the dev event has one team, so the owner's board shows no rival; the hidden-rival case is covered by the route test.
