---
title: Rebuild door pieces, corridors and gates in HD
status: doing
created: 2026-10-11
updated: 2026-10-11
---

Doors and corridors cut from the approved floor (no pixel changed); gates (closed / open) generated with the walls as reference. Blocked by: board-hd-03-walls-corners.

Acceptance criteria:
- [x] doorways and corridors seamless with the new floor (board-hd-01 passages v2)
- [ ] gates read as locked / open at board zoom; owner approved

2026-10-11 owner: "continue with the bars" → doors + corridors were already cut from the floor (board-hd-01 passages v2); this ticket is now the HD gates: sandstone frame + bronze bars, closed and open, generated with the wall stone as reference.

2026-10-11 gates: takes a/b (band palette) came out with teal bars + a gold lintel → rejected unseen; takes c/d (stone + bronze palette only): stone lintel + jambs matching the wall, five bronze bars, no crossbars. c installed through `scripts/board-hd-gates.mjs` (every gate piece = untouched crop of c; sides stacked from a two-bar column so they stay barred blocks; open = frame rows only). Manifest gates now `scale: 1`; legacy `scripts/gate-kit.mjs` pieces replaced. Waiting for the owner's verdict in the content scene (closed pair left, raised pair right).
