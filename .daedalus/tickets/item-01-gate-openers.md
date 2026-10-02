---
title: Add Key, Lockpick Set and Skeleton Key gate opening
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** All three gate openers (`key:<metal>`, `lockpick-set`, `skeleton-key`) open an adjacent locked gate through the shared use-item pipeline.

**Description:** Owner brief 2026-10-01: a Key opens one locked gate (keys also drop from Monster Rooms), a Lockpick Set opens it with 50 % odds and is used up either way, a Skeleton Key always opens it. Spec `docs/DUNGEON-SYSTEMS.md` §3 rows 9, 17, 25, §6 (key drops), §7 vault, §12 Q4 (metal keys stay unless the owner decides otherwise).

**Functional requirements:**
- Target: one adjacent `Edge.door` the team has not opened; with several, the existing door chooser in `client/src/game/hotbarUse.ts` asks which.
- Key: a metal key opens only a door of its own metal (`Door.key`); a vault door (room-types-11) accepts any metal key.
- Lockpick Set: server rolls `rules.lockpick.successChance` *(dev default 0.5)*; success → door opens; failure → door stays locked; the set is consumed both times.
- Skeleton Key: opens any locked door (normal or vault); consumed.
- Never opens a challenge door (`Edge.challenge`, CA only) or a teleport edge; rejected with a reason, item kept.
- Opened doors stay open for this team only (`TeamState.openedDoors`, `edgeKey`).

**Technical notes:**
- Registry entries in `shared/src/game/items.ts` (`target: 'adjacent-door'`); handlers `server/src/game/items/key.ts` (prefix `key:`), `server/src/game/items/lockpick-set.ts`, `server/src/game/items/skeleton-key.ts`.
- Move the door logic out of `useKey` in `shared/src/game/engine.ts` into a pure `openDoor(board, state, to, opener, rules, rng)`; keep `POST /api/game/use-key` as a thin alias that calls the pipeline (old clients keep working), `useKeyForTeam` in `server/src/game/service.ts` goes through `withTeamStates`.
- RNG: seeded server RNG (`event.seed` + action id, spec §9); the client never rolls. Lockpick odds are in the public rules subset so the tooltip can show "50 %".
- `item_events` row: `applied` (opened) or `no-effect` (lockpick failed). Feed + visual hook (`sys-11`, `sys-15`: gate-open / lockpick-break moment).
- `hotbarAction` gains lockpick/skeleton cases (any locked adjacent door, not only matching metal).

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`

Acceptance criteria:
- [x] Key opens only its own metal's door; key consumed (`server/src/game/items/gate-openers.test.ts`, `useItem.test.ts`). Vault doors do not exist yet (`room-types-11`): add the any-metal rule to `key.ts` with them
- [x] Lockpick: success opens, failure keeps the door locked; consumed in both cases; odds read from rules (tests with successChance 0 and 1). Replaying one action id is not reachable through `useItem` (it mints the id); determinism of the rng itself is `rng.test.ts`
- [x] Skeleton Key opens any locked door (test; vault doors when they exist)
- [x] Invalid targets (no door, already open, not adjacent, no target) are rejected before consuming (test). Challenge doors do not exist on the board type yet
- [x] Keys keep the modal's door step; Lockpick Set and Skeleton Key use the board gate picker from `sys-12` (adjacent locked doors pulse, the modal confirms by room name): `/art/lockpick-confirm.png`, `/art/lockpick-result-1.png` ("The lockpick snapped. The door stays shut."), `/art/lockpick-result-2.png` ("Click! The lock gave way." + the door drawn open). Phone layout of that picker: `/art/target-mode-modal-confirm-phone.png` (sys-12). The Skeleton Key could not be shown live (the only adjacent door was already open); it shares the flow and is covered by the tests
- [x] `/api/game/use-key` still works (routes test); WS nudge sent (`teams`); the feed line "used a Lockpick Set: opened a door." came back on reload

**Test scenarios:**
- Given a team next to a bronze door with an iron key, when it uses the iron key, then it is rejected ("needs key:bronze") and the key is kept.
- Given `lockpick.successChance` 0.5 and seed S, when the same action id is replayed, then the outcome is identical (deterministic).
- Given a failed lockpick, when the team uses a second lockpick on the same door, then it rolls again with a new action id.
- Given two adjacent locked doors, when a Skeleton Key is tapped, then the player picks one and only that one opens.
- Given the team already opened the door, when it uses a key on it, then rejected "door already open", item kept.
- Given a reconnect after opening, then the door shows open and the inventory count is the server's.

**Notes (2026-10-02, done):**
- Handlers `server/src/game/items/lockpick-set.ts` (seeded `rng() < rules.lockpick.successChance`; `applied` / `no-effect`, detail `{ to, picked }`) and `skeleton-key.ts` (detail `{ to, opened: true }`); `key.ts` now also reports `opened: true`. `lockedDoorTo` / `openDoor` from `sys-04` are the shared gate check.
- Hero lines by detail flag (`resultLine`): `picked: true` → "Click! The lock gave way.", `picked: false` → "The lockpick snapped. The door stays shut."; a key / skeleton opening says nothing (the door is drawn open). Feed: "opened a door" / "the lock held". The Thief's Hand's empty-bag case is now an explicit `nothingToSteal` flag so the no-effect line is never wrong for another item.
- The 50 % odds are in `publicRules.lockpick`; the registry text says "It may fail" — showing the number in the modal is an `item-modal-04` wording question for the owner.
