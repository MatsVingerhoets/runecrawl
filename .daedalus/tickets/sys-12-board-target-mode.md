---
title: Add a board targeting mode for rooms, chests and gates
status: doing
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** When an item needs a place on the board, the player taps it on the board: valid targets light up, the player picks one, confirms or cancels.

**Description:** Owner brief 2026-10-01: Clairvoyance, Cartographer's Ink, Footprints, Bait Chest, Mimic Detector and the gate items (Key, Lockpick Set, Skeleton Key) target rooms, chests or gates. `docs/DUNGEON-SYSTEMS.md` §3 `target` column defines what is valid; the server still decides (`sys-04`).

**Functional requirements:**
- `PixiBoard` select mode entered from the hotbar with `{ item, targetKind, valid: id[] }`; normal tap-to-move is off while it is active.
- Target kinds: `room` (an unrevealed room for Clairvoyance / Ink; any known room for Footprints), `completed-room` (Bait Chest: a room this team completed), `known-chest` (Mimic Detector), `adjacent-gate` (Key / Lockpick / Skeleton Key: locked gates next to the hero).
- Valid targets come from a pure filter over `TeamView` (registry-derived), or from a server list when the view cannot tell; invalid rooms are dimmed, valid ones outlined/pulsing.
- Tap a valid target → confirm step ("Use Clairvoyance on this room?" with the item effect from the registry) → `POST /api/game/use-item`; cancel by a cancel button, Escape, or tapping the item again.
- Works while zoomed and panned, and on touch (a pan drag does not count as a tap).
- No valid target → the hero says why in the speech bubble and select mode does not open; the item is not used.
- Server rejection → the bubble shows the reason; mode closes; item kept.

**Technical notes:**
- `client/src/game/PixiBoard.tsx`: new `targetMode` prop; reuse the cell `pointertap` handlers in `draw()` (around the room container `c.on('pointertap')`) and the gate taps (`gate.on('pointertap')`); highlight layer above rooms, below the speech layer; respect `installPanZoom` drag threshold.
- `client/src/game/hotbarUse.ts`: `HotbarAction` gains `{ kind: 'select-target', item, targetKind, valid }`; filters per `ItemDef.target` (`sys-02`) with unit tests. The existing `choose-door` question can stay as a fallback for keys.
- Confirm UI as a speech-bubble question (existing `Speech.options`), so no new overlay over the board.

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`

Acceptance criteria:
- [ ] `hotbarUse.test.ts`: valid-target filters for each target kind (unrevealed room, completed room, known chest, adjacent gate)
- [ ] Tapping a valid room and confirming sends `use-item` with that room id; cancel sends nothing
- [ ] A pan drag in select mode does not select; tap works at zoom 0.5× and 3×
- [ ] No valid target → bubble message, item unchanged
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone): highlights, confirm step, rejection

**Test scenarios:**
- Given Clairvoyance and every nearby room already visited, then valid targets are only rooms not yet visited or revealed.
- Given a Lockpick and two locked gates next to the hero, then both gates highlight and nothing else.
- Given the player taps a dimmed room, then nothing happens (or a short bubble "not that one"), mode stays open.
- Given a WS refresh arrives during select mode (another team moved), then the mode stays open and valid targets are recomputed.
