---
title: Content kit 4: content placement and scale rules
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/CONTENT-KIT.md` (new "Placement" section). Blocked by: content-kit-01-visual-spec. Rules so sprites never look wrong-sized, floating or inconsistently placed: entrance, chest, key, loot, enemies, interactables, markers. Sizes relative to the room (max width/height as a share of the floor), centre anchoring, floor-contact point and vertical offset, footprint, allowed/prohibited zones (never over walls, doorways or the label band), distance from walls and doors, shadow policy. Encoded in `roomKit.ts` so `mazeLayout` uses it.

Acceptance criteria:
- [x] Rules documented with sizes as fractions of the floor rect, plus the resulting pixel values for the 160px cell
- [x] Anchor / floor-contact / vertical-offset convention defined per category; shadows allowed or not, decided
- [x] `roomKit.ts` exposes the slots (primary content, enemy, reward, marker) and a test proves they never overlap walls, doors, the label band or each other
- [x] Large assets are clamped to the max share so no sprite can dominate a room; the room centre stays readable

Done 2026-09-28: `art/CONTENT-KIT.md` §5b + `CONTENT_AREA` / `CONTENT_SLOTS` / `slotRect()` in roomKit.ts (primary 48×40 @ (80,88), enemy 40×48 @ (80,96), reward 20×20 @ (116,88), marker 16×16 @ (44,62); three lanes; no shadows); 4 placement tests (inside the area, off doors/label band, lanes disjoint, registry fits). `contentParts` now stands sprites on the contact point.
