---
title: Room kit 10: overlay placement rules
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-09-wear-overlays. Procedural, seeded from the room id: 1 floor variant, 0–1 wall / 0–1 corner-edge / 0–1 floor overlay, 25% of rooms bare, centre 60% clear, no overlapping boxes, never in a doorway. **Corridor update:** also 0–1 overlay per corridor, half the corridors bare, edges only, never on the corridor centre line (blocked by corridor-kit-05 for that part).

Acceptance criteria:
- [x] Pure placement function in `client/src/game/roomKit.ts` with tests for every rule — rooms (`overlayParts()`: wear levels, one piece per zone, centre/door/overlap-free, first piece a solid mark) and corridors (`corridorOverlayParts()`: 0–1, half bare, off the centre line and end blocks); 17 kit tests
- [x] Board screenshot: rooms vary subtly, none overcrowded, centres clear (owner approved the wear set and corridor wear 2026-09-28)
