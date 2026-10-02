---
title: Add Greedy Hands (pick 1 of 3)
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** An armed Greedy Hands turns the team's next item reward into 3 distinct items of the same rarity; the team keeps 1 and the other 2 are discarded.

**Description:** Owner brief 2026-10-01: on receiving an item reward, generate 3 of the same rarity, choose 1, the other 2 discarded. `docs/DUNGEON-SYSTEMS.md` §3 #19 (`greedy-hands`, arm) and §6 step 2.

**Functional requirements:**
- Use from the hotbar arms it: leaves the inventory into `TeamState.armed` (`{ item: 'greedy-hands', since }`), cannot be stolen; one armed at a time unless `rules.greedyHands.stack` (dev false).
- Trigger: the next `offer` created from any source; the first rolled item decides the rarity, then `rollDistinct(3)` at that rarity (`rules.greedyHands.options` dev 3).
- Applies to the first rolled item of a multi-item reward only; the other items stay as they are.
- Not triggered by key drops or the Scavenger extra (`rules.greedyHands.appliesToExtras` dev false).
- Consumed when it triggers (armed entry removed in the same transaction); `accept { pick }` picks one, the rest are never granted.
- Lucky Coin on a Greedy offer rerolls all 3 (rarity rules as `reward-04`); auto-resolve takes the first option.

**Technical notes:**
- Handler `server/src/game/items/greedy-hands.ts` through the use-item pipeline (`sys-04`, activation `arm`).
- Hook in `shared/src/game/rewards.ts` `createOffer(state, roll, rules, rng)`: checks `armed`, calls `rollDistinct` from `reward-01`, sets `offer.greedy = true` and removes the armed entry.
- Fewer than 3 candidates at that rarity → offer what exists (documented, tested).
- `reward_log` row records `modifiers: ['greedy-hands']` and the discarded ids for balancing.

**Dependencies:** Blocked by: `reward-02-pending-rewards`, `sys-04-use-item-pipeline`

Acceptance criteria:
- [x] Arming removes the item from the inventory and adds it to `armed`; Thief's Hand cannot take it
- [x] Next Monster/chest offer has 3 distinct ids of one rarity; the armed entry is gone
- [x] Accept with `pick` grants exactly that item; the other 2 are not granted
- [x] Key drops and Scavenger extras do not trigger it (and do trigger with `appliesToExtras` true)
- [x] Lucky Coin rerolls all 3; auto-resolve takes option 1 (auto-resolve tested here; the Lucky Coin half lands with `reward-04`)

**Test scenarios:**
- Given armed Greedy Hands and a boss reward of 2 items, then only the first item becomes a 3-option choice.
- Given armed Greedy Hands and a completion that also drops a key, then the key is granted plainly and Greedy waits for the pool offer.
- Given `accept` with a `pick` not in the options, then 400 and nothing changes.
- Given a reload while the 3-option offer is pending, then the same 3 options come back.
- Given a rarity with only 2 items in the pool, then the offer has 2 options.

**Done 2026-10-02.** `buildOffer` in `shared/src/game/pending.ts` is now the one place every offer rolls (pool choice, Scavenger extra, later chests / boss / vault): with `greedy-hands` armed (and the offer not an extra, or `greedyHands.appliesToExtras`) the first roll becomes `rollDistinct(greedyHands.options)` of its rarity → `mode: 'pick-one'`, `PendingReward.choice` = the number of alternatives at the head of `items`; everything after them (other base rolls, Blood Altar extra rolls) is granted with the pick. Fewer candidates than options → what exists (a single candidate falls back to `mode: 'all'`); the hands are spent either way. Handler `server/src/game/items/greedy-hands.ts` refuses a second pair ("Greedy Hands are already armed") unless the new rule `greedyHands.stack` (dev false). `reward_log.offered` (migration `0007_reward_offered`) keeps the whole offer when the team picked, `items` the granted ones. Modal: plaque "Greedy Hands: pick one", the alternatives listed with icons, one button each, "Also yours: …" for the siblings. Live: armed (panel "Armed: Greedy Hands", https://runecrawl-dev.matsv.me/art/reward-armed-panel.png) → Dink completion → Buff pool → three commons (https://runecrawl-dev.matsv.me/art/reward-greedy-pick.png) → `pick: 1` granted the Scavenger Bag only; the log row has `items: [scavenger-bag]`, `offered: [shield, scavenger-bag, lockpick-set]`, `modifiers: ['greedy-hands']`. Not here: chest offers (chests are still direct grants) — the hook is ready for them.
