---
title: Let the inventory hold more item types than the hotbar
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** A team can hold any number of the 30 item types: the hotbar keeps 9 slots and the rest goes into a bag panel, with an info card per item.

**Description:** Owner brief 2026-10-01 grows the item list to 30; the 9-slot hotbar from `inventory-hotbar` overflows. `docs/DUNGEON-SYSTEMS.md` §3 (rarity, activation `use | held | arm`) and §5 (`armed`, `pouched`). Owner rule: the inventory sits under the board, never over it.

**Functional requirements:**
- Hotbar shows the first 9 item types in registry order (`sys-02`); a bag button (with a count of hidden types) opens a bag panel with all item types.
- Bag panel under the board (pushes the page, never overlays the board); scrolls on phone; closes with the button or Escape.
- Item info card (tap/long-press or hover): name, rarity colour, description from the registry, activation ("works on its own", "arm it, then it waits"), count, and state: held, pouched (n protected), armed.
- Armed items (`TeamState.armed`) shown in their own small row ("waiting for: next item reward"), not as usable slots; they cannot be tapped to use.
- Using an item from the bag works exactly like from the hotbar (same `hotbarAction`).
- Rarity colours from one shared map (also used by the pickers, `sys-13`).

**Technical notes:**
- `client/src/game/Hotbar.tsx` (9 DOM slots, 56/48/40 px steps): add the bag button + `Bag.tsx` panel; reuse the slot sprite `ui_slot_01` and item icons (`item-icons-01`); new art only through the owner, one part at a time.
- `TeamView.state` in `shared/src/game/view.ts` gains `armed` and `pouched` (own team only).
- `client/src/game/hotbarUse.ts` `hotbarItems` stays the single order; split into `hotbarSlots(…, 9)` + `bagItems(…)` with tests.
- `App.tsx` places the panel under the hotbar.

**Dependencies:** Blocked by: `sys-02-item-registry`, `inventory-hotbar`

Acceptance criteria:
- [ ] `hotbarUse.test.ts`: 12 item types → 9 in the hotbar, 3 more in the bag, order stable
- [ ] Info card shows name, rarity colour, description, held/pouched/armed state (component test)
- [ ] Armed items appear in the armed row and are not usable
- [ ] The bag never overlaps the board at any width (checked at 1280 px and 390 px)
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone): full hotbar, open bag, info card, armed row

**Test scenarios:**
- Given exactly 9 item types, then no bag count badge is shown (or it shows 0, per the owner).
- Given a pouched Mirror Charm, then the card says "1 protected from theft".
- Given an item is stolen while the bag is open, then the WS refresh removes it and an open info card for it closes.
- Given a phone 390 px wide, then the bag scrolls inside the page and the board stays fully visible above it.
