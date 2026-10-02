---
title: Add Sealed Pouch
status: doing
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** A Sealed Pouch protects one owned item unit from theft until that unit is used or taken out.

**Description:** Owner brief 2026-10-01: protect one owned item from theft until it is consumed or voluntarily removed from the pouch. Spec §3 row 26, §5 `pouched`.

**Functional requirements:**
- Target: one unit of an item the team owns (item picker, `sys-13`), excluding `sealed-pouch` itself and units that are not stealable anyway (Legendary) — rejected before consume, "nothing to protect".
- Effect: `TeamState.pouched[item] += 1`; the pouch is consumed; the unit stays in `inventory` (pouched is a protected subset, `pouched[item] ≤ inventory[item]`).
- Protects only against theft (Thief's Hand, incl. reflected); does not block Shield-type effects, Anvil/Joker sacrifice or use.
- Using a pouched item un-pouches it: any consumption of item X lowers `pouched[X]` only when no unpouched unit is left (unpouched units are spent first).
- "Take out": a hotbar action that sets the unit free; the pouch is discarded (not returned).
- Several pouches may protect several units (one unit each).

**Technical notes:**
- Registry entry `sealed-pouch` (uncommon, buff, `target: 'owned-item'`, use); handler `server/src/game/items/sealed-pouch.ts`; take-out is an action of the same handler (`POST /api/game/use-item` with `{ item: 'sealed-pouch', action: 'take-out', target: item }` or a dedicated route from `sys-04`).
- One invariant helper `consumeUnit(state, item)` in `shared/src/game/items.ts` (from `sys-03`) keeps `pouched` ≤ `inventory` for every consumer (item use, held triggers, Anvil, Joker, theft).
- `TeamView.state.pouched` sent to the own team only; `client/src/game/Hotbar.tsx` draws a pouch badge/count on the slot.
- `item_events` `applied`; visual hook `sys-15` (pouch seal on the slot).

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`, `sys-13-pickers`

Acceptance criteria:
- [ ] Pouching a Shield: pouch consumed, `pouched.shield` 1, Shield still usable/held (test)
- [ ] Thief's Hand never takes a pouched unit (test with `thiefs-hand` handler or a stub of `stealableUnits`)
- [ ] Using the item spends unpouched units first; invariant pouched ≤ inventory holds everywhere (property test)
- [ ] Take-out frees the unit and discards the pouch (test)
- [ ] Hotbar pouched badge verified with daedalus-browse screenshots (desktop + 390 px phone)
- [ ] Persisted; reload shows the same pouched state

**Test scenarios:**
- Given 2 Shields, 1 pouched, when a hostile item is blocked by a Shield, then the unpouched one is consumed first and the pouch remains.
- Given 1 pouched Shield only, when it blocks a curse, then the Shield and its protection are gone.
- Given the team tries to pouch a Swap Stone, then rejected (not stealable), pouch kept.
- Given 2 Lockpick Sets with 1 pouched and nothing else, when a Thief's Hand hits, then exactly the unpouched set is taken and `pouched` stays 1 ≤ inventory 1.
- Given a reconnect, then the badge reappears from the server view.
