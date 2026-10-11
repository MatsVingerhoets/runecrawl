---
title: Add the Forager's Pouch relic
status: done
created: 2026-10-11
updated: 2026-10-11
---

Every logged drop that counts toward no task fills the pouch; at `crypt.pouchSize` (10) it gives one roll from the normal Monster Room drop table and starts over. Spec: `docs/DUNGEON-SYSTEMS.md` §7a.

Blocked by: crypt-02-relics-tomb-seers-eye (relic state + chips).

Acceptance criteria:
- [x] the progress router counts a drop into `pouch` only when it advanced no task, and only with the relic
- [x] at the pouch size: one Monster Room reward roll (normal odds, normal pending-reward flow), counter back to 0
- [x] the relic chip shows the count (e.g. 7 / 10); feed line when it pays out
- [x] router tests (on-task drop does not count, off-task does, payout at 10); lint + tests pass

Done 2026-10-11: `TeamState.pouch` (STATE_VERSION 7), `crypt.pouchSize` 10; `routeProgress` fills the pouch (`pouched`) with one per ignored item line; `pouchRewardOn` (crypt.ts) turns each full pouch into a `source: 'pouch'` choose-pool offer (normal odds, no next-monster modifiers); Dink path saves the state and the ignored rows (replay-safe); chip shows the fill bar + "7 / 10"; "Pouch full!" modal; feed line on accept. Captures: /art/crypt-03-pouch-modal.png, /art/crypt-03-pouch-chip.png.

2026-10-11 follow-up (owner, option A): only off-task loot lines worth `crypt.pouchMinValue` (100k) gp or more count — Dink `priceEach` × quantity is parsed now; unpriced lines never count. The chip text names the threshold.
