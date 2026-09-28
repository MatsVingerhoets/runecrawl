---
title: Content kit 4: content placement and scale rules
status: todo
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/CONTENT-KIT.md` (new "Placement" section). Blocked by: content-kit-01-visual-spec. Rules so sprites never look wrong-sized, floating or inconsistently placed: entrance, chest, key, loot, enemies, interactables, markers. Sizes relative to the room (max width/height as a share of the floor), centre anchoring, floor-contact point and vertical offset, footprint, allowed/prohibited zones (never over walls, doorways or the label band), distance from walls and doors, shadow policy. Encoded in `roomKit.ts` so `mazeLayout` uses it.

Acceptance criteria:
- [ ] Rules documented with sizes as fractions of the floor rect, plus the resulting pixel values for the 160px cell
- [ ] Anchor / floor-contact / vertical-offset convention defined per category; shadows allowed or not, decided
- [ ] `roomKit.ts` exposes the slots (primary content, enemy, reward, marker) and a test proves they never overlap walls, doors, the label band or each other
- [ ] Large assets are clamped to the max share so no sprite can dominate a room; the room centre stays readable
