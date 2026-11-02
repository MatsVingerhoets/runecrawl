---
title: Add the multi-boss room kind to the game
status: done
created: 2026-10-31
updated: 2026-11-02
---

A Monster Room variant whose task has a goal per boss (all required). The task card shows a section per boss; a boss's pet clears only that boss's goal (today `DropTask.pet` clears the whole task). The generator places about 50 of them on the 1.5× board.

Blocked by: board-size-15x, multi-room-01

Acceptance criteria:
- [x] A per-boss task (shared types, engine, parse, tests) — as a Monster Room (`kind: 'task'`) whose requirements name their `boss`, not a new room kind (see notes)
- [x] A pet clears only its own boss's goal (engine test)
- [ ] (moved to task-pool-02) Generator places ~50 multi rooms on the bigger board from the multi task pool (board test)
- [x] Task card shows one section per boss (checked at 1280 and 1920×950) — look B

Notes:
- 2026-11-02: engine done. `DropRequirement.boss` / `.pet` (a line's boss, and its pet that fills only that line); `taskBosses`, `isMultiBoss`, `requirementMet` / `requirementProgress` (pet → line full); HUD lines and `taskGoal` count through them; `isDropTask` checks the strings. A multi room stays `kind: 'task'` so every Monster Room rule (barrier, chest, modifiers, scouting, rivals) keeps working; "multi" is a property of its task (`isMultiBoss`). The barrier's triple knot shows on uncleared barriers of a multi room (multi-room-03 hookup, PixiBoard `multiAhead`).
- Placing ~50 multi rooms belongs with loading the sim pool into the game (task-pool-02): the placeholder pool has no multi tasks, and the sim's `from: boss` maps straight onto `boss` (pets to add per boss).
- Task card MOCK (2026-11-02): a section per boss, two looks behind dev `&card=a|b` on https://runecrawl-dev.matsv.me/preview?scene=layout&boss=trio&card=b (samples `zulrah-vorkath`, `trio`); side by side https://runecrawl-dev.matsv.me/art/multi-card-mock.png. A: header (check box + boss) + lines + "or <pet> (pet)" line; B: the pet as a dim icon at the header's right (full once got), a row shorter per boss. Owner 2026-11-02: "B is the coolest" → built (`BossSection` in Hud.tsx), look A and the `&card=` switch removed; samples stay at `/preview?scene=layout&boss=trio|zulrah-vorkath`. Ticket done; placement + the shared-item check live in task-pool-02.
- Open for task-pool-02: progress counts per ITEM, not per boss — an item two bosses share (Dragon pickaxe / 2h in the Wilderness trio's `all()` lists) would tick every boss's line at once. Keep each boss's list to its own uniques, or attribute drops to a boss.
