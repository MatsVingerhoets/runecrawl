---
title: Grow the labyrinths 1.5× for smaller rooms
status: todo
created: 2026-10-29
updated: 2026-10-29
---

Owner 2026-10-29: rooms shrink to 7–10 player-hours (task-pool-01), so the board grows ≈ 1.5× to keep the event length; same rectangular shapes. Measured on the generator (20 seeds): 9×9 / 7×10 / 12×6 = 226 rooms, 162 Monster Rooms, fog path ≈ 93 Monster Rooms (×1.4 vs today's 66). Specs live in `server/src/game/boards/placeholder.ts`; chests/specials already scale with `n / 49`, but `specialPool.*.max` (1 per kind, portals 3) does not.

Acceptance criteria:
- [ ] `placeholder.ts` grids 9×9 / 7×10 / 12×6 (start corners kept), loops scaled with the area
- [ ] special-room caps raised so bigger labyrinths keep their share of specials (owner OK on the numbers)
- [ ] board tests updated and green (`--maxWorkers=2`)
- [ ] board view checked live at 1280 and 1920×950: whole labyrinths readable, camera / scrolling fine
- [ ] owner OK on a screenshot of each labyrinth
