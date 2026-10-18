---
title: Let the inventory hold more item types than the hotbar
status: done
created: 2026-10-01
updated: 2026-10-18
---

**Goal:** A team can hold any number of item types: when they don't fit the hotbar, its last slot becomes "+N" and opens a bag with the rest.

**Description:** The hotbar shows as many slots as fit (`useHudScale` / `hudLayout`: 16 at 1920, at least `HOTBAR_SLOTS` 10). Until now item types beyond the slots were silently dropped (`slice(0, slots)`). Rescoped 2026-10-18: the item info card is the ItemModal (item-modal-03) and armed items already show in the TeamPanel's Active Effects, so neither is part of this ticket; desktop-first (no phone checks). Owner rule: the inventory sits under the board, never over it.

**Functional requirements:**
- More item types than slots → the row shows `slots − 1` items plus a "+N" slot (N = item types in the bag); otherwise no "+N".
- "+N" opens the bag: more rows of the same stone bar right under the hotbar, collapsed into one grid (one shared wall between rows, owner 2026-10-18) (pushing the page down, never over the board), the rest in the same order (`hotbarItems`).
- Open bag: "+N" stays, brass, with the brass well rim (same rim as hover).
- A bag item works exactly like a hotbar item (tap → ItemModal → Use item).
- The bag closes with "+N" again, with Escape (when no item modal is open — the modal takes the first Escape), and by itself when it becomes empty.

**Technical notes:**
- `client/src/game/hotbarUse.ts` `splitHotbar(items, slots)` → `{ bar, bag }`, tested in `hotbarUse.test.ts`.
- `client/src/game/Hotbar.tsx`: `.hotbar-stack` root, `.hotbar-more` slot, `.hotbar-bag` rows; styles in `client/src/styles.css`.
- The preview scene `/preview?scene=hotbar&items=…` now renders in the play screen's `hud-row` (same scaling).

**Dependencies:** none (sys-02, inventory-hotbar done).

Acceptance criteria:
- [x] `hotbarUse.test.ts`: 12 item types in 10 slots → 9 in the row, 3 in the bag, order stable; exactly 10 → no bag
- [x] Bag opens / closes with "+N", Escape (after the modal), item modal opens from a bag item (checked live at 1920)
- [x] Never over the board: captures at 1280 × 800 and 1920 × 950 (`/art/hotbar-bag-{closed,open}-{1280,1920}.png`)
- [x] Owner OK ("that is really good", 2026-10-18)

**Test scenarios:**
- Given exactly as many item types as slots, then no "+N" slot is shown.
- Given the last bag item is used, then the bag closes and "+N" goes away.
