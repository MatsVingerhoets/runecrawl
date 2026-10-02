---
title: Add a board targeting mode for rooms, chests and gates
status: done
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
- No valid target → the modal's Pick a target is disabled with the reason; select mode does not open; the item is not used. *(was: the hero says why in the bubble — superseded by the item modal, item-modal-03)*
- Server rejection → the hero's bubble shows the reason (outcome feedback stays with the hero); mode closes; item kept.

**Technical notes:**
- `client/src/game/PixiBoard.tsx`: new `targetMode` prop; reuse the cell `pointertap` handlers in `draw()` (around the room container `c.on('pointertap')`) and the gate taps (`gate.on('pointertap')`); highlight layer above rooms, below the speech layer; respect `installPanZoom` drag threshold.
- `client/src/game/hotbarUse.ts`: `HotbarAction` gains `{ kind: 'select-target', item, targetKind, valid }`; filters per `ItemDef.target` (`sys-02`) with unit tests. The existing `choose-door` question can stay as a fallback for keys.
- Confirm UI = the item modal again, naming the pick ("Use the Footprints on Cave slimes?" → Use item / Cancel; Cancel returns to picking). *(was: a speech-bubble question — owner 2026-10-02: "all items need to use the modal")*

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`

Acceptance criteria:
- [x] `hotbarUse.test.ts`: valid-target filters for each target kind (unrevealed room, completed room, known chest, adjacent gate)
- [x] Tapping a valid room and confirming sends `use-item` with that room id; cancel sends nothing (live: Footprints on Cave slimes → consumed, answer stored)
- [x] A pan drag in select mode does not select (the existing drag guard turns stage events off after a drag); taps are Pixi hit-tests in world space, so zoom does not matter — not separately captured
- [x] No valid target → the modal's Pick a target is disabled with 'Nothing on the board to use it on right now.' (the modal replaced the bubble question, item-modal-03); mode never opens, item unchanged
- [x] Verified with daedalus-browse: `/art/target-mode-confirm.png` (highlights + confirm question), `/art/target-mode-dim.png` (an invalid room washed dark), `/art/target-mode-phone.png`; server rejections come back as the hero's refusal line (same path as every item)

**Test scenarios:**
- Given Clairvoyance and every nearby room already visited, then valid targets are only rooms not yet visited or revealed.
- Given a Lockpick and two locked gates next to the hero, then both gates highlight and nothing else.
- Given the player taps a dimmed room, then nothing happens, mode stays open.
- Given a WS refresh arrives during select mode (another team moved), then the mode stays open and valid targets are recomputed.

**Done 2026-10-02.** `validTargets(view, item)` in `client/src/game/hotbarUse.ts` (per item: Clairvoyance = known rooms without content intel and not visited; Ink = without exits intel; Bait Chest = `RoomView.completed` (new, from `state.completed`); Footprints = any known room without an answer; Mimic Detector = known unopened chests; Lockpick / Skeleton Key = rooms behind locked doors next to the hero; keys keep their door step). `hotbarAction` → `{ kind: 'select-target', item, targetKind, valid }`; `modalState` passes it through, the modal's ask line becomes "Pick a room on the board." and the button "Pick a target" (`ITEM_REASONS.noTarget` when nothing qualifies). `App.tsx` holds `targeting` (the item) and derives the valid rooms from every view, so a WS refresh keeps the mode and recomputes; empty → the mode ends and the hero says "Nothing left to use that on." `PixiBoard` gets `targetMode` + `onTarget`: a `targets` layer (over frames, under tokens) with a pulsing gold outline on valid rooms and a 45 % dark wash on the rest (select mode only — visited rooms stay fully lit otherwise), cursors follow, every known cell is tappable, a tap on a valid room calls `onTarget`, anything else is swallowed, the boss gate tap is off meanwhile. The hero asks "Use the Footprints on <room>?" with yes / never mind in the bubble; yes posts `use-item` with `{ room }` (`{ to }` for gates); cancel = never mind, Escape, or tapping the slot again (`.is-targeting` outline). Bubble answers got an explicit `hitArea` (Pixi hit-tests text only through one; also wider for fingers). Tests: `hotbarUse.test.ts` (validTargets per kind), `itemModal.test.ts`.
**Changed 2026-10-02 (owner: "why is the item use with the bubble and not the item modal we created earlier? … all items need to use the modal").** The confirm after the board pick is the modal again: `ItemModal` gets `confirmTarget={{ label }}` + `onUseTarget` (state `use-target`), `App.tsx` holds `pendingTarget` and re-opens the modal on `onTarget`; Cancel closes it and the board keeps picking. The bubble only prompts while picking ("Which room do I use the Footprints on? > never mind" — the touch cancel) and carries server refusals; it never confirms an item any more. Captures: `/art/target-mode-modal-confirm.png`, `/art/target-mode-modal-confirm-phone.png`.

2026-10-02 owner: "i like that the modal asks to use it and that then the hero asks where" — the modal → bubble prompt → board tap → modal confirm sequence is approved.
