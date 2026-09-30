---
title: Portal 3: reusable portal in PixiJS
status: done
created: 2026-09-30
updated: 2026-09-30
---

Blocked by: portal-02-three-dungeons. A `portalParts()` / renderer helper that stacks the layers as AnimatedSprites centred in the middle of the room (owner), usable in any room without a redesign: the teleport room (boss-teleport 1–2) and the boss room's return teleport. Replaces boss-teleport-04.

Acceptance criteria:
- [x] One helper, placement at the floor centre of any room, cell or boss room (+ tests); works under the fog rules (hidden out of view like other content)
- [x] Shown in the teleport room and the boss room on `/`; no extra cost per frame worth measuring
- [x] Owner approves in both rooms

Closed 2026-09-30 (owner): already live — `portalPart()` (roomKit.ts, tested) is drawn by `roomContent()` in `PixiBoard.tsx` in the teleport room and fades with the room's content under the fog rules. The boss room return teleport was dropped (owner decision: no return portal, committed once teleported), so that half is void.
