---
title: Support kill-count requirements from Dink KILL_COUNT
status: done
created: 2026-10-01
updated: 2026-11-16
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
- [x] Owner approval recorded in `DECISIONS.md` (via `sys-00`) before any code
- [x] `parse.test.ts`: `KILL_COUNT` fixtures parse boss, count, time, PB; malformed payloads → `invalid`
- [x] `engine.test.ts`: a kill task completes after N kill events; the reported total (e.g. 1500) adds only 1
- [x] Dink route test: a kill outside the event window is ignored; inside it counts for the right team
- [x] Admin undo removes a counted kill and the progress goes back

**Test scenarios:**
- Given a "Kill 5 Zulrah" room and a first `KILL_COUNT` with count 812, then progress is 1/5, not complete.
- Given a boss name with odd casing or a name not in the activity table, then it is ignored and logged, not crashing.
- Given two team members kill Zulrah at the same time, then both kills count once each (transaction from `sys-03`).
- Given a task "50 Zulrah kills or 1 Tanzanite fang", then a fang drop completes it at 3/50 kills.

2026-10-01 owner approved after research (DECISIONS): Dink `KILL_COUNT` matches "Your X kill / chest / completion count is" (bosses, Barrows chests, Gauntlet, raids) and fires every N kills by the player's Dink kill-count interval. Count the **increase** of `extra.count` per player + boss since the last message this event (the first message counts 1), never the total. Extra criteria:
- [x] Dink setup panel tells players: kill-count interval = 1, send personal-best times on
- [x] Interval > 1 (count jumps by N) adds N; a lower or equal count adds nothing (tests)
- [x] Owner approval recorded (2026-10-01)

2026-11-16 — built (owner: "go ahead with the rest", for the Blood Contracts).
- **Shape chosen: a kill is a progress unit named `kill:<boss>`** (`shared/src/game/kills.ts`: `killItem`, `killBoss`, `killLabel`, `killTask`, `killIncrease`), the boss as Dink's `extra.boss` names it. A kill requirement is an ordinary `DropRequirement` (`{ items: ['kill:Zulrah'], count: 50 }`), NOT the `{ kind: 'kill', activity, count }` union the ticket sketched: router, mixed options, modifiers, drops log and admin undo then work unchanged, and no activity table is needed for counting.
- `TeamState.killSeen` holds each member's last count per boss; `recordKill` (`server/src/dink/service.ts`) adds the increase and saves the new count even when no task wanted the kill. The Dink route runs it after the CA check for every `KILL_COUNT`.
- Counted kills are `drops` rows (`item_name` `kill:<boss>`, `npc` = boss), so `undoDrop` takes them back like any drop. That path is covered by the existing undo tests for the contract / room trackers, not by a kill-specific undo test.
- Dink's default "Kill Count Interval" is 50 (checked in DinkPluginConfig): the setup panel now tells players to set it to 1.
- Tests: `shared/src/game/kills.test.ts` (14), `server/src/dink/routes.test.ts` (kill by increase, retry, interval 5, other boss remembered, outside the window).
- Not done here: wording kill units for players on the task card (`killLabel` exists; wired in with the contract UI).

