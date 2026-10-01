---
title: Detect Combat Achievement completions
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** A CA completion is recorded once per team from Dink (CA unlock or kill time) or an approved screenshot, and handed to the progress router so the bonus, Hall, door and prestige features can react.

**Description:** Owner brief 2026-10-01: CA objectives are tracked automatically where possible. `docs/DUNGEON-SYSTEMS.md` §8 Detection (`ca-unlock`, `kill-time`, `manual`), §5 `ca_completions`, §9 transactions. Today `server/src/dink/parse.ts` only parses `LOOT`.

**Functional requirements:**
- Parse Dink `COMBAT_ACHIEVEMENT` (`extra.tier`, `extra.task`, `extra.taskPoints`, …) and `KILL_COUNT` (`extra.boss`, `extra.count`, `extra.time` ISO-8601 duration, `extra.isPersonalBest`); verify field names against the Dink docs (https://github.com/pajlads/DinkPlugin/blob/master/docs/json-examples.md) with a fixture each.
- Matching: `ca-unlock` → `extra.task` equals `detection.taskName` (case/whitespace-insensitive); `kill-time` → `extra.boss` equals `detection.boss` and parsed seconds ≤ `detection.maxSeconds` (missing `time` → no match). Only CAs enabled for the event are considered.
- Same gates as loot: valid personal token, RSN match via `sameRsn`, running event and `withinEventWindow`, player on a team.
- `ca_completions` row: `event_id, team_id, user_id, ca_id, source ('dink-ca' | 'dink-kill' | 'manual' | 'admin'), status ('counted' | 'undone'), raw jsonb, at`; unique (event, team, ca) among counted rows unless the CA is `repeatable`.
- Manual path: a player claims a CA with a screenshot through `manual-upload-approval`; counted only on admin approval.
- Admin undo marks the row `undone` and reverts what the router granted where possible (pending reward removed, door re-closed only if unused); logged with `logAdmin`.
- One-time-unlock caveat: `ca-unlock` CAs cannot fire for a member who already owns them; the hint text "Already have this CA? Use a speed kill or screenshot proof" is exported for the UIs.

**Technical notes:**
- `parseDinkPayload` in `server/src/dink/parse.ts` grows `{ kind: 'ca' }` and `{ kind: 'kill' }`; fixtures `server/src/dink/fixtures/combat-achievement.json`, `kill-count.json` next to `loot.json`; tests in `parse.test.ts`.
- ISO-8601 duration parser (`PT6M5.4S`) as a pure helper with tests; precision as Dink sends it.
- `recordCaCompletion` in a new `server/src/game/ca/service.ts`, inside `withTeamStates` (`sys-03`), then `progressRouter.caCompleted(...)` (`sys-10`); the kill also still feeds kill-count tasks (`sys-09`) from the same `KILL_COUNT`.
- Route branch in `server/src/dink/routes.ts` (today returns `ignored` for non-LOOT); migration `server/drizzle/000N_ca_completions.sql` + table in `server/src/db/schema.ts` (partial unique index on counted rows).

**Dependencies:** Blocked by: `ca-01-registry`, `sys-09-kill-count-tasks`, `sys-10-progress-router`

Acceptance criteria:
- [ ] Fixture tests: CA payload parsed to task/tier, kill payload to boss/count/seconds; malformed `time` → no kill-time match
- [ ] Route tests: RSN mismatch 403, outside window ignored, a second identical CA for the same team is not double counted
- [ ] A `kill-time` completion under the threshold creates one counted row and reaches the router; over the threshold creates none
- [ ] Manual claim stays pending until approval; approval counts it once; admin undo marks it `undone`
- [ ] A `repeatable` CA can be counted twice; a non-repeatable one cannot (unique index test)

**Test scenarios:**
- Given a player who already owns Corrupted Gauntlet Speed-Runner, when they beat it again, then no `COMBAT_ACHIEVEMENT` arrives but the `KILL_COUNT` time still matches the `kill-time` detection.
- Given two members of one team finishing the same CA at the same moment, then one row is counted (unique index inside the transaction).
- Given two teams completing the same CA, then each team gets its own row (multi-team).
- Given a server restart between the webhook and the view refresh, then the completion is still shown (reload).

2026-10-01 owner research answer (DECISIONS Q7): with the OSRS setting "Combat Achievement Tasks – Repeat completion" ON, the game prints the completion again and Dink re-sends `COMBAT_ACHIEVEMENT` (Dink warns it "will fire duplicates" — we want them). So CAs are repeatable by default; a repeat has an unchanged `totalPoints`. Extra criteria:
- [ ] Dink setup panel tells players to turn the repeat-completion setting ON
- [ ] Repeat payload (same task, `totalPoints` unchanged) counts as a completion during the event (fixture test)
