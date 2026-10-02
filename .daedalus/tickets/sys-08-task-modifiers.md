---
title: Add per-team task modifiers (effective task requirements)
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** A team can face a harder or easier version of a room's task (Curse of Burden, Cursed Shrine, Blood Altar) without changing the shared board.

**Description:** Owner brief 2026-10-01: some effects add or remove required drops for one team only. `docs/DUNGEON-SYSTEMS.md` §5 defines `taskModifiers: { id, target: {room} | 'next-monster' | 'next-boss', delta, source }[]`; §7 gives the shrine/altar deltas.

**Functional requirements:**
- `effectiveTask(room, state, rules)`: the room's base `DropTask` with the team's matching modifiers applied to every requirement of every option.
- Targets: `{ room }` (that room only), `'next-monster'` (the next task room the team arrives at that it has not completed), `'next-boss'` (the next boss room). Floating targets bind to a concrete room on arrival and are then room-bound.
- A delta changes `count` by `delta` steps; for points requirements one step = `rules.taskModifiers.pointsStep` per task (dev default: the lowest item value in the requirement's `points` map); never below 1 step.
- Stacking: total delta per room capped by `rules.taskModifiers.maxStack` (dev default +3 / −1); extra modifiers are kept but ignored and the source item is still consumed (decide with the item ticket).
- A modifier is removed when its room is completed; bypassed (Cloak) rooms drop room-bound modifiers.
- `applyDrop`, `taskComplete` and `taskWants` use the effective task, so a drop that already met the base count does not complete a cursed room.
- View: the room's task shows the effective count and the base, e.g. "3 (was 2)", plus the source item name.

**Technical notes:**
- `shared/src/game/engine.ts`: new `effectiveTask`; `applyDrop(board, state, item, quantity)` gains `rules`; `arrive()` binds floating modifiers. `DropRequirement` / `DropTask` in `types.ts` unchanged (base stays on the board).
- `shared/src/game/view.ts`: `RoomView.task` = effective task; new `RoomView.taskBase?: DropTask` and `taskModifiers?: { source, delta }[]` only for rooms the team can see.
- Config keys in `EventRules` (`sys-01`): `taskModifiers.pointsStep`, `taskModifiers.maxStack`.
- Client task text (`TextBoard.tsx`, Pixi room label) renders "(was n)".

**Dependencies:** Blocked by: `sys-03-state-transactions`, `sys-01-rules-config`

Acceptance criteria:
- [x] `effectiveTask` for count and points requirements, multi-option tasks, min 1, stack cap (`shared/src/game/modifiers.test.ts`)
- [x] a `'next-monster'` modifier binds on arrival at the next uncompleted task room and not at a chest or completed room; `'next-boss'` waits for a boss room (`modifiers.test.ts`)
- [x] with +1 on a 1-unit task, the first drop leaves the room open and the second completes it (and drops the modifier) (`modifiers.test.ts`)
- [x] `view.test.ts`: the view shows effective count, base and source; an untouched room carries no base (the view is built from the own state only, so rival modifiers cannot appear)
- [x] Task line shows "0/11 (was 10) Fishing bait · Curse of Burden +1" — `/art/curse-reflected.png` (desktop), `/art/curse-task-phone.png` (390 px). The Pixi room label is the task title (static text), so the count change shows in the panel line only for now

**Test scenarios:**
- Given a −1 modifier on "1x Dragon bones", then the requirement stays 1 (min 1).
- Given a "100p Zilyana" task with points 100/50 and +1, then the requirement becomes 150 (step = lowest value 50).
- Given a team already has 2/2 progress when a +1 curse lands on its current room, then the room is no longer done and needs 1 more.
- Given a Curse on `'next-boss'` and the team then teleports into the boss room, then the boss task is +1.

**Notes (2026-10-02, done):**
- `shared/src/game/modifiers.ts`: `roomModifiers`, `roomDelta` (sum clamped to ±`rules.taskModifiers.maxStack` — ONE symmetric cap instead of the brief's +3 / −1, since `sys-01` gave one key; extra modifiers stay listed but add nothing), `requirementStep` (1 unit, or for points the lowest item value, else `rules.taskModifiers.pointsStep`), `effectiveTask`, `bindModifiers`, `dropRoomModifiers`, `modifierSummary`.
- Engine: `arrive()` drops the left room's modifiers (completed, bypassed or abandoned — so a Smoke Bomb out of a cursed room ends the curse) and binds floating ones to the new room; `applyDrop(board, state, item, qty, rules)` reads the effective task and drops the modifier on completion. Dink's `recordLoot` passes `ctx.rules`.
- View: `RoomView.task` is the effective task; `taskBase` + `taskModifiers` ride along only when a modifier changed it; `buildTeamView(..., rules)`; `viewForTeam` passes `ctx.rules`.
- Client: `TextBoard` task line "x/3 (was 2) …" + brass "Curse of Burden +1" note (`.task-modified`). Board-side visuals (curse mark on the room) stay in `sys-15`.
