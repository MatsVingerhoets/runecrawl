---
title: Add Clairvoyance item (reveal a 3x3 area)
status: todo
created: 2026-09-27
updated: 2026-10-01
---

Using Clairvoyance lets the team click a spot on the map; every room whose grid cell lies in the 3x3 area around it becomes permanently revealed for that team (not visited, just visible through the fog).

Blocked by: team-inventory, live-board-pixi (needs a clickable map)

Acceptance criteria:
- [ ] `TeamState.revealed` rooms are included in the fog view; revealing never marks rooms visited or unlocks moves
- [ ] Server validates the click (cell within board bounds), consumes one Clairvoyance, reveals rooms with |dx|<=1 && |dy|<=1 (test)
- [ ] Chest contents stay hidden even when a chest room is revealed (test)
- [ ] Available from chests on the placeholder board; map click UI on the Pixi board

2026-10-01 — **Superseded** by `item-10-room-scouting` (owner's final item list: Clairvoyance reveals ONE chosen room's contents/task, not a 3×3 area). Proposal: delete this ticket once the owner agrees (`sys-00-spec-signoff`, spec §12 Q5).
