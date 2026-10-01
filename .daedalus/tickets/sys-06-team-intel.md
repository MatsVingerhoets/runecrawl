---
title: Add per-team intel layers to the fog view
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** A team can know more about a room than the fog shows (its kind, its content, its exits, sightings, footprints, hints), and the view sends exactly that knowledge and nothing more.

**Description:** Owner brief 2026-10-01: Clairvoyance, Cartographer's Ink, Footprints, Tracking Rune, Boss Locator, the compasses and the Altar all reveal pieces of the board. `docs/DUNGEON-SYSTEMS.md` §5 lists `TeamState.intel`; the fog model stays as in `fog-of-war-00-visibility-model`.

**Functional requirements:**
- `TeamState.intel`: per room `{ kind?, content?, exits? }` (content = task / chest present / trial); `sightings` (Tracking Rune snapshot: team, room, at); `footprints` (room → teams that passed, as the item defines it); `hints` (compass: target room or direction text).
- `buildTeamView` merges intel into `RoomView`/`EdgeView`: a room known only by intel is sent with what is known (e.g. `kind` without `task`), flagged `intel: true`, `visited: false`.
- Revealed exits add edges of that room (with door / one-way flags, door open state per team) without revealing the neighbours' contents.
- Never leaked: chest contents, the `mimic` flag (only Mimic Detector reveals it, as its own intel field), other teams' state, rooms not in intel or fog.
- Board renders three revealed states: kind only (room icon in fog), kind + content (task text / chest), exits only (openings drawn, interior fogged).
- Intel survives reload (persisted in `team_state`) and is not cleared by moving.

**Technical notes:**
- `shared/src/game/types.ts` (`intel` shape, default in `normalizeState`), `shared/src/game/view.ts` (`buildTeamView`, `visibleRooms` stays fog-only; add `knownRooms` = fog ∪ intel).
- `RoomView` gains optional `intel?: { kind?: true; content?: true; exits?: true; mimic?: boolean }`.
- Client: `client/src/game/mazeLayout.ts` (`FogState` gets an intel state; `FOG_DIM`), `client/src/game/fog.ts`, and `PixiBoard.tsx` `roomCell`/`roomContent` for the three states. Visual detail stays minimal here; polish goes through `sys-15` / the owner.
- No item handlers here: they write intel through small helpers (`revealKind`, `revealContent`, `revealExits`) added in this ticket and tested.

**Dependencies:** Blocked by: `sys-03-state-transactions`

Acceptance criteria:
- [ ] `view.test.ts`: a room with `intel.kind` only sends `kind` and no `task`, no `chest`, no `name` if the name gives the content away
- [ ] `view.test.ts`: no view ever contains chest `contents` or the `mimic` flag unless `intel.mimic` is set (property-style test over every room)
- [ ] `view.test.ts`: revealed exits add only that room's edges; neighbour rooms appear at most as fogged positions
- [ ] `mazeLayout.test.ts` covers the new intel fog state
- [ ] Board shows kind-only, content and exits-only rooms; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given Clairvoyance revealed a chest room, when the view is built, then it shows `kind: 'chest'` and `chest: { emptied }` but not its contents or mimic flag.
- Given Ink revealed exits of a far room, then its edges show doors as locked (team has not opened them) and the room interior stays unknown.
- Given the team later visits a room with intel, then the normal visited view wins and nothing is duplicated.
- Given admin reveal (`revealAll`), then intel flags do not break the full view and chest contents still stay hidden.
