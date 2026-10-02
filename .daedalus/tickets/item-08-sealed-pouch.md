---
title: Add Sealed Pouch
status: done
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
- [x] Pouching a Shield: pouch consumed, `pouched.shield` 1, Shield still usable/held (`server/src/game/items/sealed-pouch.test.ts`; a pouched Shield still blocks — `useItem.test.ts`)
- [x] Thief's Hand never takes a pouched unit (real `thiefs-hand` handler: 2 Lockpick Sets, 1 sealed → the loose one goes, the next hand is `no-effect`)
- [x] Using the item spends unpouched units first; invariant pouched ≤ inventory holds everywhere (property test over seal / consume / add / unseal in `shared/src/game/items.test.ts`)
- [x] Take-out frees the unit and discards the pouch (test; `takeOut()` in `useItem.ts`, `POST /api/game/take-out`)
- [x] Verified with daedalus-browse: `/art/sealed-pouch-confirm.png` (modal names the item), `/art/sealed-pouch-sealed.png` (hero line + brass badge on the Shield slot), `/art/sealed-pouch-modal.png` + `-phone.png` (note under the description + Take out of pouch button), `/art/sealed-pouch-take-out-step.png`, `/art/sealed-pouch-taken-out.png`
- [x] Persisted; reload shows the same pouched state (the phone capture is a fresh page load after the seal)

**Test scenarios:**
- Given 2 Shields, 1 pouched, when a hostile item is blocked by a Shield, then the unpouched one is consumed first and the pouch remains.
- Given 1 pouched Shield only, when it blocks a curse, then the Shield and its protection are gone.
- Given the team tries to pouch a Swap Stone, then rejected (not stealable), pouch kept.
- Given 2 Lockpick Sets with 1 pouched and nothing else, when a Thief's Hand hits, then exactly the unpouched set is taken and `pouched` stays 1 ≤ inventory 1.
- Given a reconnect, then the badge reappears from the server view.

**Notes (2026-10-02, done):**
- Shared rules in `shared/src/game/items.ts`: `sealReason(state, item)` ('nothing to protect' for another pouch, an unstealable item, an all-sealed or missing one), `sealUnit`, `unsealUnit`; `consumeUnit` (from item-07) keeps the invariant for every consumer.
- Handler `server/src/game/items/sealed-pouch.ts` (`validate` → `sealReason`, `apply` → `sealUnit`, detail `{ sealed }`). Take-out is its own route `POST /api/game/take-out { item, rev }` → `takeOut()` in `useItem.ts` (row lock + stale guard, logged as a `sealed-pouch` row with `detail.takeOut`); not a `use-item` action because the team uses no item it owns there.
- Client: brass count at the top-left of the slot (`.hotbar-seal`; the cream stack count stays bottom-right) + tooltip "(1 sealed in a pouch)"; the item's modal shows a note under the description (`pouchedNote`) and a brown "Take out of pouch" button that leads to its own confirm step ("Take the Shield out of its pouch? The pouch is lost." → Take it out / Cancel). Hero lines: "Our Shield is sealed away. No thief can take it." / "Our Shield is out of its pouch. A thief could take it again."
- The badge is a text stop-gap until a pouch-seal sprite exists (`sys-15` / icon track); the owner has not reviewed the badge look yet.
