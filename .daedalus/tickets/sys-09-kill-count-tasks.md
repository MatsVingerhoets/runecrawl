---
title: Support kill-count requirements from Dink KILL_COUNT
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** A task can require kills of a boss or activity, counted only from live Dink `KILL_COUNT` events received during the event.

**Description:** Owner brief 2026-10-01 uses kill tasks (Blood Contract "Kill 50 Zulrah", Trials, CA kill-time detection). `PROJECT.md` lists kill-count tasks as a non-goal because totals can be stacked; `docs/DUNGEON-SYSTEMS.md` §12 Q2 proposes counting only live events. Build only if the owner says yes in `sys-00-spec-signoff`.

**Functional requirements:**
- New requirement kind: `{ kind: 'kill', activity, count }` next to today's drop requirement (drop stays the default kind, old boards keep working).
- Tasks get an optional `activity` id (e.g. `zulrah`, `corrupted-gauntlet`) used by kill requirements and the CA registry (§8).
- Parse Dink `KILL_COUNT`: boss name, count, completion time, personal best flag; map boss name → `activity` through a table (exact names as Dink sends them).
- Each `KILL_COUNT` notification inside the event window adds 1 kill for that activity; the reported total `count` is stored but never used for progress.
- Kill progress is per room like drop progress and follows the same reset and completion rules; mixed options ("50 kills or 1 unique") work.
- Completion time is stored for CA `kill-time` detection (`ca-03`), not used here.

**Technical notes:**
- `server/src/dink/parse.ts`: `DinkParse` gains `{ kind: 'kill'; kill: DinkKill }` with `boss`, `count`, `time` (seconds or null), `isPersonalBest`; fixtures in `server/src/dink/fixtures/` from the Dink json-examples doc.
- `shared/src/game/types.ts`: `DropRequirement` becomes a union (`kind?: 'drop'` default); `requirementScore`, `taskComplete`, `taskWants` in `engine.ts` handle kills; progress key `kill:<activity>`.
- Activity table in `shared/src/game/activities.ts` (data, names checked against the OSRS Wiki, never guessed).
- Stored as `drops` rows with a kill marker or a new `kills` table; decide in the ticket, keep admin undo working.
- `withinEventWindow` in `server/src/dink/service.ts` gates kills like loot. Routing to contracts/trials is `sys-10`.
- Update `PROJECT.md` non-goals in the same commit once approved.

**Dependencies:** Blocked by: `sys-00-spec-signoff`

Acceptance criteria:
- [ ] Owner approval recorded in `DECISIONS.md` (via `sys-00`) before any code
- [ ] `parse.test.ts`: `KILL_COUNT` fixtures parse boss, count, time, PB; malformed payloads → `invalid`
- [ ] `engine.test.ts`: a kill task completes after N kill events; the reported total (e.g. 1500) adds only 1
- [ ] Dink route test: a kill outside the event window is ignored; inside it counts for the right team
- [ ] Admin undo removes a counted kill and the progress goes back

**Test scenarios:**
- Given a "Kill 5 Zulrah" room and a first `KILL_COUNT` with count 812, then progress is 1/5, not complete.
- Given a boss name with odd casing or a name not in the activity table, then it is ignored and logged, not crashing.
- Given two team members kill Zulrah at the same time, then both kills count once each (transaction from `sys-03`).
- Given a task "50 Zulrah kills or 1 Tanzanite fang", then a fang drop completes it at 3/50 kills.

2026-10-01 owner approved after research (DECISIONS): Dink `KILL_COUNT` matches "Your X kill / chest / completion count is" (bosses, Barrows chests, Gauntlet, raids) and fires every N kills by the player's Dink kill-count interval. Count the **increase** of `extra.count` per player + boss since the last message this event (the first message counts 1), never the total. Extra criteria:
- [ ] Dink setup panel tells players: kill-count interval = 1, send personal-best times on
- [ ] Interval > 1 (count jumps by N) adds N; a lower or equal count adds nothing (tests)
- [x] Owner approval recorded (2026-10-01)
