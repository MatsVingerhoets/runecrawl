---
title: Add Key, Lockpick Set and Skeleton Key gate opening
status: doing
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
- [ ] Key opens only its own metal's door; any metal opens a vault door; key consumed (test)
- [ ] Lockpick with a fixed seed: success opens, failure keeps the door locked; consumed in both cases; odds read from rules (test with successChance 0 and 1)
- [ ] Skeleton Key opens any locked door, normal or vault (test)
- [ ] Invalid targets (no door, already open, challenge door, not adjacent) are rejected before consuming (test)
- [ ] Hotbar door chooser works for all three; verified with daedalus-browse screenshots (desktop + 390 px phone)
- [ ] `/api/game/use-key` still works; WS nudge sent; state survives reload

**Test scenarios:**
- Given a team next to a bronze door with an iron key, when it uses the iron key, then it is rejected ("needs key:bronze") and the key is kept.
- Given `lockpick.successChance` 0.5 and seed S, when the same action id is replayed, then the outcome is identical (deterministic).
- Given a failed lockpick, when the team uses a second lockpick on the same door, then it rolls again with a new action id.
- Given two adjacent locked doors, when a Skeleton Key is tapped, then the player picks one and only that one opens.
- Given the team already opened the door, when it uses a key on it, then rejected "door already open", item kept.
- Given a reconnect after opening, then the door shows open and the inventory count is the server's.
