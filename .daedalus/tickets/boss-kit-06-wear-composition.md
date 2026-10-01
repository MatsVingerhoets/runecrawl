---
title: Boss kit 6: wear + final composition pass
status: todo
created: 2026-09-29
updated: 2026-10-01
---

Part 6 of `art/BOSS-ROOM.md`: kit wear overlays on the boss room's walls and floor edges only (never the path, dais or centre), then a full-room review at 1× and zoomed against normal rooms. Blocked by: boss-kit-05.

Acceptance criteria:
- [x] Wear placed by the kit rules on the big room's zones; test
- [x] Side-by-side shot with normal rooms: clearly more important, clearly the same tileset (`/art/boss-room-final.png`)
- [ ] Owner signs off; `art/BOSS-ROOM.md` status updated

2026-09-29 — `bossWearParts()`: the kit's `overlayParts` per quarter (a 160 cell at the pitch), keeping only side-wall pieces on the outer side, bottom strip + bottom corners, floor pieces within 28 px of the outer walls; never the back wall, path, dais, pillars, braziers or label band (test over 5 keys). Captures `/art/boss-wear-01.png`, `/art/boss-room-final.png` (1×, beside normal rooms). Awaiting the owner's sign-off.

2026-09-29 — owner asked to animate the braziers and make the sun disk glow: 4-frame fire loop per brazier (out of step), 8-step ping-pong glow pulse over the disk with one extra ember tone pair (spec's glow exception); `Part.frames/fps/phase` → `AnimatedSprite` in `partSprite()`; tests for both. Captures `/art/boss-glow-peak-x3.png`, `-low-x3.png`, `/art/boss-anim-room.png`. Awaiting the owner's sign-off on the whole room.

2026-10-01 — back to todo (board hygiene, one ticket in doing): work is built (wear + brazier/sun-disk animation); only the owner's sign-off of the final composition is left.
