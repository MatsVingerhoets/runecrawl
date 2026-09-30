---
title: Portal 3: reusable portal in PixiJS
status: todo
created: 2026-09-30
updated: 2026-09-30
---

Blocked by: portal-02-three-dungeons. A `portalParts()` / renderer helper that stacks the layers as AnimatedSprites centred in the middle of the room (owner), usable in any room without a redesign: the teleport room (boss-teleport 1–2) and the boss room's return teleport. Replaces boss-teleport-04.

Acceptance criteria:
- [ ] One helper, placement at the floor centre of any room, cell or boss room (+ tests); works under the fog rules (hidden out of view like other content)
- [ ] Shown in the teleport room and the boss room on `/`; no extra cost per frame worth measuring
- [ ] Owner approves in both rooms
