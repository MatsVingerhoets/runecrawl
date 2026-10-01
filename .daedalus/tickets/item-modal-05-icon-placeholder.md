---
title: Show a neutral placeholder sprite for items without an icon
status: todo
created: 2026-10-01
updated: 2026-10-01
---

Only the bronze key has an icon today (`item-12-icons-final-list` draws the rest one by one), but the modal needs a large sprite for every item. Pending the owner's answer in `item-modal-00-spec`: a neutral placeholder (e.g. a wrapped bundle with a "?" tag) in the agreed UI palette, used in the modal and the hotbar until the real icon exists.

Acceptance criteria:
- [ ] Placeholder authored by script at icon size (24 px → integer-scaled), passes content-check
- [ ] Modal and hotbar fall back to it for any item without `ui_item_<id>_01`; never a broken image
- [ ] Owner approves it in the modal on `/preview?scene=item-modal`
