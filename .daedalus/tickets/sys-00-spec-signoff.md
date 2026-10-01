---
title: Get owner sign-off on the dungeon systems spec
status: done
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** The owner answers the 8 open questions in the dungeon systems spec, so every `sys-*`, `item-*`, `contract-*`, `reward-*`, `boss-reward-*`, `room-types-*` and `ca-*` ticket builds on agreed rules.

**Description:** The owner brief 2026-10-01 (final item list, room types, Combat Achievements) was written up as `docs/DUNGEON-SYSTEMS.md`, status DRAFT. Some proposals in it conflict with `PROJECT.md` (public tokens, no kill-count tasks, light sabotage). Nothing in this epic starts before this ticket is done.

**Functional requirements:**
- Walk the owner through `docs/DUNGEON-SYSTEMS.md` §12, one question at a time, with the proposal and the trade-off:
  1. rival positions (`visibility.rivals` 'in-sight' vs 'always'), 2. kill-count tasks from live Dink `KILL_COUNT`,
  3. Blood Contract size cap, 4. metal keys vs one generic Key, 5. old items (`dash`, `skip`, `steal`, 3×3 `clairvoyance`),
  6. protection order Mirror vs Shield, 7. one-time `ca-unlock` CAs, 8. what stays in `locked-rooms-01-rules`.
- Also confirm the pool dev defaults in §6 are fine as a starting point (owner balances later through config).
- Record each answer, with the date and the owner's words, in `.daedalus/DECISIONS.md` (newest first).
- Amend the spec and the affected tickets; change the spec status from DRAFT to agreed.

**Technical notes:**
- Docs only, no code. Files: `docs/DUNGEON-SYSTEMS.md` (§12 → answered; amend §3–§8 where an answer changes a rule), `.daedalus/PROJECT.md` (non-goals line about kill count; the "everyone sees every token" sentence if Q1 = 'in-sight'), `.daedalus/FEATURES.md` (#18 dash/skip, #26 Clairvoyance, #27 Steal per Q5).
- Existing tickets to update or close per Q5/Q8: `steal-item.md`, `clairvoyance-item.md`, `locked-rooms-01-rules.md`. Propose deletion to the owner; do not delete unasked.
- Answers that pick a config value (Q1, Q3, Q6) become the dev default in `DEFAULT_RULES` (`sys-01-rules-config`), not a constant.
- Write down new terms in the spec's §1 table if the owner renames anything.

**Dependencies:** none

Acceptance criteria:
- [x] All 9 §12 questions answered by the owner in chat, each recorded in `DECISIONS.md` with the date
- [x] `docs/DUNGEON-SYSTEMS.md` amended; status line says agreed + date; §12 shows each answer
- [x] `PROJECT.md` / `FEATURES.md` match the answers (kill-count non-goal, token visibility, old items)
- [x] Every ticket whose scope changed has a dated note (at least `sys-07`, `sys-09`, `steal-item`, `clairvoyance-item`, `locked-rooms-01-rules`)
- [x] Docs and ticket edits committed together

**Test scenarios:**
- Given the owner keeps `'always'` for rivals, when `sys-07` is read, then it says the rule ships with 'always' as dev default and Tracking Rune still makes sense (or the owner accepts it is weak).
- Given the owner refuses kill-count tasks, then `sys-09` is marked as not to build (note, owner decides deletion) and `sys-10` no longer depends on it.
- Given the owner wants one generic Key, then the item registry ticket and the door model notes say so before `sys-02` starts.
- Given an answer is "not sure yet", then the spec keeps the proposal as dev default and the question stays listed as open, not silently decided.

2026-10-01 done: owner answered all 9 (Q2 and Q7 after research: Dink `KILL_COUNT` and repeat CA completions both work with the right settings). Answers in DECISIONS.md and spec §12; `steal-item` / `clairvoyance-item` deleted.
