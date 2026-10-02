---
title: Build the reusable item modal component
status: done
created: 2026-10-01
updated: 2026-10-02
---

The one React component for every item (`art/ITEM-MODAL.md` §1–§4): name plaque → integer-scaled item sprite → description → optional warning / why-not line → "Use this item now?" → Use item / Cancel. Hotbar taps open it instead of the hero's speech prompt (`itemPrompt` retired); Use item continues to the item's follow-up (request, door choice, later the `sys-13` pickers).

Acceptance criteria:
- [x] Hotbar tap opens the modal; nothing is used before Use item; Cancel / Escape / backdrop consume nothing
- [x] Backdrop dims the board (no heavy blur); focus is trapped in the modal and returns to the slot on close
- [x] Sprite crisp (nearest-neighbour, integer scale ~100–160 px); long names and descriptions wrap
- [x] Disabled Use item + reason for held items, keys without a door, and items whose effect is not built yet; modal stays open
- [x] Keys: one door → opens it; several doors → door choice after Use item
- [x] Open ~160 ms fade + scale, close ~120 ms fade; reduced motion respected
- [x] One component for all 30 items, texts from the registry; unit tests for the availability rules
- [x] Verified with daedalus-browse on desktop + 390 px phone (Cloak, Shield, Bronze Key, Blood Contract); owner approves

**Progress 2026-10-02:** built, waiting for the owner's OK. `client/src/game/ItemModal.tsx` (the component: approved frame pieces, rarity line under the sprite, hostile warning line in button red, door step replaces the buttons, focus trap + Escape + backdrop, fade/scale via CSS in `styles.css`), rules in `itemModal.ts` (`modalState`, `itemWarning`, 9 tests), hotbar tap opens it (`Hotbar.tsx`, slot passed for focus return), `itemPrompt` removed from `hotbarUse.ts`; the hero's bubble stays for server refusals and stale clicks. Driven in the headless browser on `/preview?scene=hotbar`: tap → open, Escape / backdrop → closed with nothing used + focus on the slot, Use item → one `use-item`. Captures `/art/item-modal-cloak.png`, `/art/item-modal-shield-disabled.png`, `/art/item-modal-key-doors.png`, `/art/item-modal-contract-phone.png`. 256 tests, lint green.

**Done 2026-10-02:** owner approved ("looks good!").
