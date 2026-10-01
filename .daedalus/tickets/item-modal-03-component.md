---
title: Build the reusable item modal component
status: todo
created: 2026-10-01
updated: 2026-10-01
---

The one React component for every item (`art/ITEM-MODAL.md` §1–§4): name plaque → integer-scaled item sprite → description → optional warning / why-not line → "Use this item now?" → Use item / Cancel. Hotbar taps open it instead of the hero's speech prompt (`itemPrompt` retired); Use item continues to the item's follow-up (request, door choice, later the `sys-13` pickers).

Acceptance criteria:
- [ ] Hotbar tap opens the modal; nothing is used before Use item; Cancel / Escape / backdrop consume nothing
- [ ] Backdrop dims the board (no heavy blur); focus is trapped in the modal and returns to the slot on close
- [ ] Sprite crisp (nearest-neighbour, integer scale ~100–160 px); long names and descriptions wrap
- [ ] Disabled Use item + reason for held items, keys without a door, and items whose effect is not built yet; modal stays open
- [ ] Keys: one door → opens it; several doors → door choice after Use item
- [ ] Open ~160 ms fade + scale, close ~120 ms fade; reduced motion respected
- [ ] One component for all 30 items, texts from the registry; unit tests for the availability rules
- [ ] Verified with daedalus-browse on desktop + 390 px phone (Cloak, Shield, Bronze Key, Blood Contract); owner approves
