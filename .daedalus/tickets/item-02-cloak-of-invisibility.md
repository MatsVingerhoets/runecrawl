---
title: Add Cloak of Invisibility
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Using a Cloak in an incomplete Monster Room lets the team sneak through it: the room becomes bypassed and the team may move on.

**Description:** Owner brief 2026-10-01: sneak through one Monster Room without completing its task, no monster loot. Spec §3 row 1 and the §5 Cloak decision: the room is **bypassed**, not completed.

**Functional requirements:**
- Target: the current room (no picker). Valid only when the current room is a Monster Room (`kind 'task'`) whose task this team has not completed.
- Boss rooms only when `rules.cloak.allowBoss` *(dev default false)*; trial, hall and encounter tasks are never cloakable.
- Effect: room id added to `TeamState.bypassed`, `currentRoomDone` true, progress cleared; the team may leave through any normal exit.
- No Monster reward (no `pendingRewards` entry, no key drop, no Scavenger Bag trigger), no CA room bonus; the room does not count as completed for stats, Bait Chest or boss placement.
- Re-entering a bypassed room is passable (`arrive` treats bypassed like done) but still never rewards.
- With an active Blood Contract: rejected while `rules.cloak.allowDuringContract` *(dev default false)* — the locked task stays locked; with an active `encounter` (mimic/bait) the Cloak is rejected (use Smoke Bomb).

**Technical notes:**
- Registry entry `cloak` (rare, pool buff, `target: 'current-room'`, activation use); handler `server/src/game/items/cloak.ts`.
- `TeamState.bypassed: RoomId[]` (added by `sys-03`, defaulted in `normalizeState`); `arrive()` in `shared/src/game/engine.ts`: `currentRoomDone = !room.task || completed.includes(to) || bypassed.includes(to)`.
- `RoomView` gets `bypassed?: true` so the board can draw it differently from completed (`shared/src/game/view.ts`).
- Reward and CA code (`reward-01-generator`, `ca-*`) must check `completed`, never `currentRoomDone`, to stay loot-free.
- `item_events` `applied`; feed line; visual hook `sys-15` (cloak fade on the hero token).

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`

Acceptance criteria:
- [x] Cloak in an incomplete Monster Room → bypassed, moves unlocked, cloak consumed (test)
- [x] Rejected (item kept) in: completed room, chest/entrance/teleport room, boss room with allowBoss false, active encounter, active contract with allowDuringContract false (tests)
- [x] No pending reward, key drop or CA bonus from a bypassed room; not in `completed` (test)
- [x] Re-entry of a bypassed room lets the team leave without a task (test)
- [x] Bypassed room visibly distinct on the board; verified with daedalus-browse screenshots (desktop + 390 px phone)
- [x] Survives reload; WS nudge to the team

**Test scenarios:**
- Given a team at 1/2 Zulrah uniques, when it uses the Cloak, then progress is dropped, the room is bypassed and no reward offer appears.
- Given a late Dink drop for the bypassed room's item after the Cloak, then it is ignored (room no longer tracks).
- Given `rules.cloak.allowBoss` true in the event overrides, when used in the boss room, then the boss is bypassed but no placement reward is granted.
- Given the team later walks back into the bypassed room, then it may leave immediately and nothing is offered.
- Given a reload right after use, then the board still shows the room bypassed and the exits open.

**Done 2026-10-02:** `cloakRoom()` in `shared/src/game/engine.ts` (pure: refusals for no task / already done / boss unless `rules.cloak.allowBoss` / encounter / contract unless `allowDuringContract`; effect = `bypassed` + `currentRoomDone` + progress dropped), `arrive()` treats bypassed like done; `RoomView.bypassed`; handler `server/src/game/items/cloak.ts` (pipeline test: consumed, persisted, logged, nudged; refusal keeps it). Board: the room's enemy sprite is drawn at 40 % alpha (`BYPASSED_ENEMY_ALPHA`, PixiBoard `roomContent`) — a shadow of the monster you sneaked past; only the skeleton has art today. Preview `/preview?scene=hotbar&bypass=<roomId>`; captures `/art/cloak-bypassed-before.png` → `-after.png`, `/art/cloak-bypassed-phone.png`. Reward / CA code reads `completed` (none exists yet; noted for `reward-01`). 264 tests, lint green.

**2026-10-02, owner:** no ghosted enemy — a cloaked room stays fully lit like any visited room. Fade removed; `RoomView.bypassed` kept as data.
