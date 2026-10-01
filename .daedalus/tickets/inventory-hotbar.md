---
title: Team inventory hotbar (Minecraft-style)
status: doing
created: 2026-09-29
updated: 2026-10-01
---

Owner, 2026-09-29: the team inventory (backend done in `team-inventory`) is shown as a fixed hotbar of slots at the bottom of the board, visually like Minecraft's: a row of framed slots, each with the item icon and a stack count, in the tomb palette. Clicking an item uses it where it can be used (key on a locked door next to you); unusable items say why. Replaces the "Inventory:" text line. Blocked by: item-icons-01 (prototype at least).

Acceptance criteria:
- [ ] Hotbar of N slots (count agreed with the owner) pinned to the screen (not the board: no pan/zoom), mobile-friendly tap targets
- [ ] Icon + stack count per slot, empty slots drawn; tooltip / long-press shows the item name
- [ ] Use from the hotbar goes through the existing server actions (e.g. use-key); errors shown; live updates via the WS refresh
- [ ] Hooks for the chest animation: an item flies into its slot (`anim-01-chest-open`)
- [ ] Verified with shots (desktop + 390 px wide); owner approves
