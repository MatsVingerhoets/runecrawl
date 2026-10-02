---
title: Show a neutral placeholder sprite for items without an icon
status: doing
created: 2026-10-01
updated: 2026-10-02
---

Only the bronze key has an icon today (`item-12-icons-final-list` draws the rest one by one), but the modal needs a large sprite for every item. Pending the owner's answer in `item-modal-00-spec`: a neutral placeholder (e.g. a wrapped bundle with a "?" tag) in the agreed UI palette, used in the modal and the hotbar until the real icon exists.

Acceptance criteria:
- [x] Placeholder authored by script at icon size (24 px → integer-scaled), passes content-check
- [ ] Modal and hotbar fall back to it for any item without `ui_item_<id>_01`; never a broken image
- [ ] Owner approves it in the modal on `/preview?scene=item-modal`

**Progress 2026-10-02:** draft for review: `scripts/item-standin.mjs` → `ui_item_unknown_01` (24 × 24): a tied cloth bundle (kit earth browns, lit top-left) with a brass cord and a bone "?" tag; content-check PASS with `--bone` (the tag is bone material). In the modal preview for every item except the bronze key (`App.tsx`, temporary until the real fallback). Captures `/art/modal-standin-zoom.png`, `-desktop`, `-phone`. Next after the owner's OK: `_m` 20 px / `_s` 16 px for the hotbar, one `itemIcon()` fallback used by the modal and the hotbar (never a broken image).
