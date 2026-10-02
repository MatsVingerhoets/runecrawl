---
title: Add Thief's Hand
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Thief's Hand steals one random stealable item unit from a chosen rival team.

**Description:** Owner brief 2026-10-01: steal one random non-Legendary item; protected (Sealed Pouch) items cannot be stolen. Spec §3 row 8 and the "validate before consuming" exception, §4 chain. Supersedes `steal-item` (propose closing it once this is done; sys-00 Q5).

**Functional requirements:**
- Target: another team of this event (team picker).
- Stealable units = target inventory minus `pouched` units, minus items whose `ItemDef.stealable` is false (Legendary by default), counted per unit; `armed` items are not in the inventory and so never stolen.
- Pick uniformly per unit (count-weighted) with the seeded server RNG; move exactly one unit to the user.
- Nothing stealable → Thief's Hand still consumed, outcome `no-effect` (avoids leaking the inventory).
- Resolution (spec §4): Mirror Charm reflects → the target steals one unit from the user (user's stealable units, user's pouch respected); Shield blocks.
- The user learns only the stolen item; neither response nor view exposes the other team's inventory.

**Technical notes:**
- Registry entry `thiefs-hand` (rare, sabotage, `target: 'team'`, hostile); handler `server/src/game/items/thiefs-hand.ts`; pure `stealableUnits(state, registry)` in `shared/src/game/items.ts` (also used by Sealed Pouch's validation).
- If the stolen unit was the last of a `blood-contract`, the user's pending contract offer is not touched (offer lives on the owner's state, contract-02).
- `withTeamStates(db, [user, target])`; `item_events` `applied | no-effect | blocked:shield | reflected` with the item id; feed for both teams; visual hook `sys-15` (item flies between hotbars on the two clients).
- Replace the `steal` entry in `ITEM_ORDER` (`client/src/game/hotbarUse.ts`) via the registry order.

**Dependencies:** Blocked by: `sys-05-hostile-resolution`

Acceptance criteria:
- [x] Count-weighted pick over stealable units only; Legendary and pouched units never taken (`shared/src/game/items.test.ts` `stealableUnits`, `server/src/game/items/thiefs-hand.test.ts` incl. a 60-use 3:1 weighting run)
- [x] Empty/all-protected target → consumed, no-effect (test)
- [x] Shield blocks; Mirror reflects as target-steals-from-user, user's pouch respected, only-legendaries → no-effect (tests)
- [x] API response and views never carry the other team's inventory (test: the response text contains none of the victim's other item ids)
- [x] User side verified with daedalus-browse: `/art/thiefs-hand-confirm.png` (modal names the team), `/art/thiefs-hand-stolen.png` + `-phone.png` (hero: "Got it! Their Smoke Bomb is ours now."), `/art/thiefs-hand-blocked.png` ("Their Shield blocked it."). The victim's feed line is `sys-11` (no feed exists yet; the victim only sees the unit vanish on the WS refresh)
- [x] Both teams nudged (`teams` = both ids); reload shows correct inventories (checked via `/api/game` after the live steal)

**Test scenarios:**
- Given target holds 3 shields and 1 lockpick, then over many seeds shields are taken ~75 %.
- Given target holds 1 Swap Stone and 1 pouched Shield only, then no-effect and the hand is gone.
- Given the target's last stealable unit is used in the same instant, then locks serialise and the steal finds what is left.
- Given a reflected steal and the user holds only Legendaries, then no-effect for the target.
- Given a reconnect on the target client, then the feed shows "Thief's Hand by <team>: lost 1 Shield".

**Notes (2026-10-02, done):**
- Handler `server/src/game/items/thiefs-hand.ts`: no `validate` on purpose (a team with nothing to steal is not told apart from one that has — the hand is spent, outcome `no-effect`); `apply` acts on `use.hostile.victim` / `beneficiary`, so a Mirror reflection is the target stealing from the user for free.
- Shared helpers in `shared/src/game/items.ts`: `stealableUnits(state)` (one entry per loose unit, sorted by id, `ItemDef.stealable` honoured), `consumeUnit` (moved out of `useItem.ts`; `consume` there is an alias) and `addUnit`.
- The hero's line after a hostile use: `resultLine(outcome, detail)` in `client/src/game/hotbarUse.ts` (stolen item, Shield / Anchor blocked, Mirror reflected variants); wired in `App.tsx` for every `use-item` call. Items whose effect shows on the board say nothing, as before.
- Live check with a temporary rival team "Ghouls" (created via the admin API, deleted afterwards with a one-off tsx script in `server/`); the owner's dev team kept the two stolen Smoke Bombs.
- `steal` in `ITEM_ORDER` was already gone (the registry's `RETIRED_ITEMS` maps it to `thiefs-hand`). Visual hook (item flying between hotbars) stays in `sys-15`.
