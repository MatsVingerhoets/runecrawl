---
title: Add the Forager's Pouch relic
status: doing
created: 2026-10-11
updated: 2026-10-11
---

Every logged drop that counts toward no task fills the pouch; at `crypt.pouchSize` (10) it gives one roll from the normal Monster Room drop table and starts over. Spec: `docs/DUNGEON-SYSTEMS.md` §7a.

Blocked by: crypt-02-relics-tomb-seers-eye (relic state + chips).

Acceptance criteria:
- [ ] the progress router counts a drop into `pouch` only when it advanced no task, and only with the relic
- [ ] at the pouch size: one Monster Room reward roll (normal odds, normal pending-reward flow), counter back to 0
- [ ] the relic chip shows the count (e.g. 7 / 10); feed line when it pays out
- [ ] router tests (on-task drop does not count, off-task does, payout at 10); lint + tests pass
