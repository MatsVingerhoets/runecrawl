---
title: OSRS item icons in the task card checklist
status: todo
created: 2026-10-21
updated: 2026-10-21
---

Owner 2026-10-21 (small extras): each ticked row of the drop checklist ("Serpentine visage · TheMatss") gets the item's OSRS inventory icon.

Blocked: the OSRS Wiki answers 502 (maintenance) on 2026-10-21.

Plan: icons from `https://oldschool.runescape.wiki/images/<Item_name>.png` (exact wiki item names, never guessed; descriptive User-Agent), fetched once and served from our side or hotlinked, with a plain box as fallback when an icon is missing.

Acceptance criteria:
- [ ] A ticked row shows the item icon at a crisp integer scale next to the name
- [ ] A missing icon falls back to the plain row; nothing breaks while the wiki is down
- [ ] Checked at 1280 and 1920 in the layout preview and live
