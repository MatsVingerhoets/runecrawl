---
title: Add the special room kinds to the board model and view
status: done
created: 2026-10-01
updated: 2026-10-11
---

**Goal:** The board model, validator and team view know every special room kind, so the generator and the room tickets can build on one shape.

**Description:** Owner brief 2026-10-01 adds Anvil, Joker, Shrine, Vault, Trial, Altar, Ancient Portal and Hall rooms and mimic chests (`docs/DUNGEON-SYSTEMS.md` §7). This ticket only adds the kinds, their payloads and fog rules; behaviour comes in `room-types-04…16`. Mimic is a hidden flag on a chest, not a new kind, so a mimic chest is indistinguishable from a normal one until opened or detected.

**Functional requirements:**
- `RoomKind` gains `anvil | joker | shrine | vault | trial | altar | ancient-portal | hall`; `task` stays the Monster Room.
- `Room.chest` gains `mimic?: boolean` (server only, never in `RoomView`).
- Per-kind payload on `Room` (all optional, typed): `trial?: { task, reward }` (filled by `room-types-12`), `vault?: { reward }` (ref into `rules.vault.reward`), `hall?: { challenges }` (CA tickets). Anvil / Joker / Shrine / Altar / Portal need no payload (rules come from `EventRules`).
- Fog: a merely adjacent room shows only its outline as today (no kind); a visited room shows its kind and payload; a room revealed through `TeamState.intel` (`sys-06`) shows what the intel grants (`kind`, `content`). Trial tasks and vault reward previews only for visited / intel `content`.
- Rooms without an OSRS challenge (anvil, joker, shrine, vault, altar, ancient-portal) never carry `task`; `arrive()` sets `currentRoomDone: true` for them.
- Placeholder render until art (`room-types-17`): a text label + left-lane marker per kind, through the content kit lanes, never a painted room.

**Technical notes:**
- `shared/src/game/types.ts` `RoomKind`, `Room`; `shared/src/game/view.ts` `RoomView.kind` + per-kind view fields, `buildTeamView` (strip `chest.mimic`, apply intel from `sys-06`).
- `shared/src/game/validate.ts` `validateBoard`: task-less kinds must not have `task`; `trial` must have `trial.task`; `ancient-portal` count per labyrinth is 0 or ≥ 2; `hall` ≤ 1 per labyrinth.
- `client/src/game/roomKit.ts` `resolveContent` (`RoomContent.kind`) + `client/src/game/mazeLayout.ts` map new kinds to a label + `CONTENT_SLOTS.marker`; `TextBoard.tsx` shows the kind name.
- `normalizeState` unchanged (no state fields here).

**Dependencies:** Blocked by: `sys-06-team-intel`

Acceptance criteria:
- [x] `view.test.ts`: `chest.mimic` never appears in any `TeamView`, even with `revealAll`
- [x] `view.test.ts`: kind-only intel shows the kind without payload; visited / adjacent / intel `content` rooms show kind + payload (adjacent rooms already show kind + task under today's fog rule, kept)
- [x] `validate.test.ts`: task on an anvil, a single ancient portal, two halls, two crypts, a trial without a task are each rejected; a vault / crypt behind its door is no soft-lock
- [x] `engine.test.ts`: arriving in each special kind sets `currentRoomDone: true`
- [x] ~~Placeholder label + marker~~ → special rooms draw as EMPTY rooms until room-types-17 art (owner 2026-09-30: no text labels in rooms; desktop-first, no 390 px); live board checked at 1920, no errors

**Test scenarios:**
- Given a mimic chest two rooms away, when the team views the board, then the room shows as an unknown outline; after visiting it shows as a plain chest (no mimic flag).
- Given Clairvoyance intel `{kind, content}` on a trial room, then the view shows kind `trial` and its task, not visited.
- Given team A visited an anvil and team B did not, then only A's view carries the kind.
- Given an old saved board view on reload, then new kinds render as placeholder labels without console errors.

Done 2026-10-11: `SPECIAL_KINDS` / `isSpecialKind` (+ `crypt` for crypt-04), `Room.chest.mimic`, `Room.hall`; `RoomView.trial` / `.hall` with content visibility; validator rules + door-only-room soft-lock exemption; `randomTeleport.exclude` gains `crypt`; client `resolveContent` → empty for special kinds.
