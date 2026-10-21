---
title: Task lines name their item group ("Zulrah uniques 3/4")
status: done
created: 2026-10-21
updated: 2026-10-21
---

Owner 2026-10-21 ("lets do the small extras first"): a task line of several items read "4 items 3/4" because a requirement had no name for its item group.

Acceptance criteria:
- [x] `DropRequirement` takes an optional `label`; rules validation accepts a non-empty string
- [x] Task card, scouted plaque and text board show the label, else "N items", else the single item's name (`requirementLabel`)
- [x] Placeholder raids read "Any unique", the 150p Bandos task "Bandos points"; the layout preview's Zulrah task "Zulrah uniques 3/4"
- [x] Typecheck, lint and the full suite pass (697 tests); checked live at 1280 ("Any unique 0/1") and in `/preview?scene=layout`
