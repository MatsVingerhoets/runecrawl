---
title: Generate room types from a configurable distribution
status: done
created: 2026-10-01
updated: 2026-10-11
---

**Goal:** The grid generator assigns room kinds from `rules.rooms.*`, scaled to each labyrinth's room count, deterministic per seed, with Monster Rooms always the majority.

**Description:** Owner brief 2026-10-01: special rooms come from a configurable pool so each dungeon has only a subset. `docs/DUNGEON-SYSTEMS.md` §7 Distribution. This also takes over the "treasure" and "mimic" kinds of `locked-rooms-01-rules` (vault = treasure behind a door, mimic = chest flag, §12 Q8); shortcut and lookout stay there.

**Functional requirements:**
- `rules.rooms.distribution` (dev defaults for n ≈ 49, stored as shares of n so 7×7, 6×8, 10×5 and masks scale): `monsterMin` 0.62, `chest` [5,7], `special` [4,6], `trial` [1,2]; entrance 1, teleport 1, rest monster.
- `rules.rooms.specialPool`: `{ kind, weight, maxPerLabyrinth }[]` (dev: anvil, joker, shrine, vault, altar, ancient-portal, each max 1, portal max 3); weighted draw without exceeding max, so a labyrinth gets a subset.
- `rules.rooms.hallChance` 0.3 (max 1 hall); `ancient-portal` 0 or ≥ 2 (a single draw is dropped or topped up to 2); `rules.rooms.mimicChance` 0.25 per chest.
- `vault`: a dead end whose only edge gets a door (`Edge.door`); never the teleport cell.
- Trial rooms get a task from `rules.trial.pool` (`room-types-12`); halls get challenges from the CA tickets (placeholder until then).
- Validator: monster rooms > half of the labyrinth's cells; teleport reachable from the entrance without keys, vaults, challenge doors, hall or trial; a vault reached only through its door is exempt from the "every room reaches the boss without keys" rule (the door is then open for that team).

**Technical notes:**
- `server/src/game/boards/grid.ts` `gridLabyrinth(spec)`: add `rules` input; keep `mulberry32(spec.seed)` order so existing boards change only by the new step (assign kinds after chest + teleport placement); dead ends from the existing `deadEnds` list.
- `GridSpec.chests` today fixes contents per chest; chest contents for the extra chests come from `reward-01-generator` (`general` pool) seeded per room.
- Boards are built at import time (`server/src/game/boards/index.ts`, `placeholder.ts`); per-event rules need `getBoard(boardId, rules)` cached per event (see note below).
- `shared/src/game/validate.ts` `validateBoard` + `flood()` with a filter for excluded kinds.

**Dependencies:** Blocked by: `room-types-01-kinds-and-view`, `sys-01-rules-config`

Acceptance criteria:
- [x] `grid.test.ts`: 500 seeds × each shape (7×7, 6×8, 10×5, one mask) pass `validateBoard` and the distribution bounds
- [x] Same seed + same rules → identical board (deep equal); a changed `specialPool` changes only kinds
- [x] No labyrinth over all seeds has exactly 1 ancient portal or more than 1 hall; per-kind max holds
- [x] Every vault sits on a dead end behind a door; teleport keyless-reachable without vault/hall/trial
- [x] Measured over seeds, mimic share of chests ≈ `mimicChance` (±0.05)

**Test scenarios:**
- Given `specialPool` with only `anvil`, when generating, then specials are anvils up to their max and the rest become monster rooms.
- Given `special` [6,6] on a 10×5 labyrinth with few dead ends, then a vault that cannot be placed is skipped, not forced.
- Given the placeholder board, when regenerated with defaults, then the teleport cell is unchanged from today's seed.
- Given an event override `mimicChance: 0`, then no chest has `mimic`.

**Done 2026-10-11:** built as specified with these deviations (DECISIONS 2026-10-11): the hall chance is `ca.hall.chance` (0.15), not `rooms.hallChance`; the vault door takes the labyrinth's own metal key (Lockpick works too) until `key:any` exists; crypt + vault get a carved dead end when no natural one is free; trials use a placeholder "Trial: …" task until `trial.pool`. Crypt placement (`crypt-05`) folded in. Boards are per event (`getBoard(id, rules)`); board-shaping rules are locked while an event runs.
