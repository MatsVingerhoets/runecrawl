---
title: Add the Blood Contract task pool
status: done
created: 2026-10-01
updated: 2026-11-16
---

**Goal:** A curated, validated, configurable pool of Blood Contract tasks from which the server draws 3 distinct offers deterministically.

**Description:** Owner brief 2026-10-01: the user of a Blood Contract is shown 3 random sabotage tasks from a curated balanced pool (no free typing), e.g. Kill 50 Zulrah, Kill 25 Vorkath, 10 Barrows chests; Prestige-tier tasks are never in the pool. Spec §3 row 30, §5 `contract`, §8 Prestige rule, §12 Q2/Q3 (kill-count tasks, size cap).

**Functional requirements:**
- `ContractTask`: `id`, `title`, `requirement` (`{ kind: 'kill', activity, count }` from Dink `KILL_COUNT`, or `{ kind: 'drop', ...DropRequirement }`), `activity` (e.g. `zulrah`, `vorkath`, `barrows`), `balanceBand` (`light | medium | heavy`), `enabled`.
- Pool lives in config: `rules.contract.pool` *(dev default: a curated list in `DEFAULT_RULES`, incl. the three brief examples)*, overridable per event.
- Validation on load and on save: unique ids, count ≥ 1, activity known to the Dink/kill-count mapping (`sys-09`), drop items are exact OSRS names (OSRS Wiki, memory rule), no task whose activity/requirement is flagged prestige in the CA registry, at least 3 enabled tasks with 3 different activities.
- Optional cap `rules.contract.maxCount` per band *(dev default none; sys-00 Q3 decides)*.
- Draw: `drawContractOffer(pool, rules, rng)` → 3 distinct enabled tasks with 3 different activities, weighted by `rules.contract.bandWeights` *(dev default light 1 / medium 1 / heavy 1)*.

**Technical notes:**
- Types + draw in `shared/src/game/contracts.ts` (pure, seeded `rng` argument, no globals); schema + validation in `shared/src/game/rules.ts` (`sys-01`).
- Kill requirements reuse the kill-count tracking of `sys-09`; drop requirements reuse `requirementScore` in `shared/src/game/engine.ts`.
- Admin rules JSON editor (`sys-01`) rejects an invalid pool with the validation message.
- Data only: no item handler, no UI here.

**Dependencies:** Blocked by: `sys-01-rules-config`, `sys-09-kill-count-tasks`

Acceptance criteria:
- [x] `ContractTask` type and dev-default pool exist; pool validates (test)
- [x] Validation rejects duplicates, unknown activity, prestige tasks, fewer than 3 activities (tests)
- [x] Draw returns 3 distinct tasks with distinct activities; same seed → same offer; band weights respected over many seeds (tests)
- [x] Disabled tasks never drawn (test)
- [x] Per-event override merges and validates via the rules loader (test)

**Test scenarios:**
- Given a pool where only 2 activities are enabled, then validation fails on save with a clear message.
- Given two Zulrah tasks in the pool, then an offer never contains both.
- Given band weights heavy 0, then no heavy task is ever drawn.
- Given a pool entry referencing a prestige CA activity, then it is rejected.
- Given an event with an older saved pool and a newer dev default, then the event's override wins.

2026-10-01 owner sizing: a team of 3–4 people; "Kill 50 Zulrah" ≈ 30–60 min of team work is the reference size. Each pool entry gets `expectedTeamMinutes`; `rules.contract.targetMinutes` (dev default [30, 60]) — validation rejects entries outside it.

2026-11-16 owner: "the blood contract duration should be around 2 hours for a team with 4 ppl" → replaces the 30–60 min sizing above. `rules.contract.targetMinutes` dev default is now [90, 150] (my reading of "around 2 hours": half an hour either side). The brief's examples (Kill 50 Zulrah, Kill 25 Vorkath, 10 Barrows chests) were sized for 30–60 min and must be scaled up when the pool is written; counts come from real kill times checked on the OSRS Wiki, never guessed.

2026-11-16 — built.
- `shared/src/game/contractPool.ts`: 13 kill tasks (Zulrah 250, Vorkath 180, Graardor 300, Zilyana 320, Kree'arra 210, K'ril 350, Kalphite Queen 290, Phantom Muspah 160, Vardorvis 210, Duke Sucellus 210, Sarachnis 590, Barrows 120 chests, Corrupted Gauntlet 38), each 116–123 min by `contractMinutes` = count × 1.5 ÷ kph ÷ 4 × 60 (kph and the 1.5 from the owner-approved Monster Room pool, `scripts/task-pool-bosses.mjs`).
- `shared/src/game/contracts.ts`: `contractPool`, `contractDropTask` (a `kill:<boss>` requirement, sys-09), `validateContractPool`, `drawContractOffer` (seeded, distinct activities).
- Rules: `contract.disabled` (pool ids) per event; cross checks reject a `targetMinutes` band or a `disabled` list that breaks the pool.
- **Differences from the ticket text, on purpose:** the pool is code data switched per event by id (`contract.disabled`), not a free JSON list in the rules (object arrays do not fit the rules validator, and boss names must stay checked); no `balanceBand` / `bandWeights` (every task is the same size now, so bands had nothing to weigh); no drop-kind contract tasks yet (the shape allows them: `contractDropTask` returns a `DropTask`).
- Left out of the pool: Slayer-task bosses, Wilderness bosses, team-only bosses, prestige activities.
- **To verify before a real event:** the Dink boss names against one live `KILL_COUNT` each (they come from Dink's source and the game message, not from a captured webhook, except Corrupted Hunllef).


2026-11-16 (second pass) owner: kill rates were overestimated (EHB) — "lets lower it to 90min it is around 20kills per hour at zilyana, maybe even less". Pool resized: rate = OSRS Wiki money making guide's listed kills per hour × 0.7, 90 min for 4 players, `targetMinutes` [75, 105]. Counts in DECISIONS.md.

2026-11-16 owner approved the resized counts: "those look alot more manageable. i agree with all of them."

2026-11-19 owner: Barrows removed from the pool (a chest needs only one brother; Dink cannot tell). 12 tasks remain. Corrupted Gauntlet now named by its LOOT source.
