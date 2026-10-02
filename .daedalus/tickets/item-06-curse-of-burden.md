---
title: Add Curse of Burden
status: doing
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Curse of Burden raises a rival team's current (or next) Monster task requirement by one.

**Description:** Owner brief 2026-10-01: the target team's current or next applicable task requirement +1 ("2 Zulrah uniques" → 3); Shield blocks. Spec §3 row 7, §4 chain, §5 `taskModifiers`.

**Functional requirements:**
- Target: another team of this event (team picker).
- Applies `+rules.curse.delta` *(dev default 1)* to the target's current room task if it is an incomplete Monster task; otherwise to its next Monster task (`target: 'next-monster'`, attached on the next arrival in an incomplete Monster Room).
- How the delta changes a task (every option's requirement `count`; points tasks) is `sys-08`'s `effectiveTask()`; this ticket only creates the modifier.
- Stacking: at most `rules.curse.maxActive` *(dev default 1)* curse modifiers pending/active on a team; over the cap → rejected before consume, reason "already cursed".
- Resolution (spec §4): Mirror Charm reflects onto the user (then only Anchor/Shield on the user, never reflected twice), Shield blocks; Portal Anchor not involved.
- Curse never makes a task complete or un-complete; it ends with the cursed task (completed, bypassed, or abandoned by leaving → a 'room' modifier is dropped on leave).
- Boss tasks are not targeted by Curse (that is Cursed Shrine's `next-boss`).

**Technical notes:**
- Registry entry `curse-of-burden` (rare, sabotage, `target: 'team'`, hostile); handler `server/src/game/items/curse-of-burden.ts`.
- Writes `TeamState.taskModifiers` entry `{ id, target: {room} | 'next-monster', delta, source: 'curse-of-burden' }`; `effectiveTask()` from `sys-08` is what `applyDrop` and `buildTeamView` use.
- `RoomView.task` shows the effective count plus a `modified: { delta, source }` marker so the client renders "2 → 3".
- `item_events` outcome `applied | blocked:shield | reflected`; feed for both teams; visual hook `sys-15` (curse mark on the task card).

**Dependencies:** Blocked by: `sys-05-hostile-resolution`, `sys-08-task-modifiers`

Acceptance criteria:
- [ ] Target mid-task at 2/2 required → now x/3, task stays incomplete (test)
- [ ] Target in a done/non-task room → modifier waits, applies on the next incomplete Monster Room (test)
- [ ] maxActive cap rejects before consume (test); delta and cap read from rules
- [ ] Shield blocks, Mirror reflects onto the user (tests)
- [ ] Target's task card shows the raised count; verified with daedalus-browse screenshots (desktop + 390 px phone)
- [ ] Persisted in team_state; reload shows the same effective task; both teams nudged

**Test scenarios:**
- Given target task "2 Zulrah uniques" with 1 counted, when cursed, then it needs 3 and shows 1/3.
- Given target already has an active curse and maxActive 1, then a second curse is rejected and kept.
- Given target leaves the cursed room by Smoke Bomb, then the room modifier is gone and does not jump to another room.
- Given a reflected curse while the user has a Shield, then the user's Shield blocks it and nothing applies.
- Given a drop and a curse land concurrently, then row locks serialise them and the room completes only if the drop was first.
