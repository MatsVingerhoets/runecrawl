---
title: Clean up after the Board HD round
status: todo
created: 2026-10-11
updated: 2026-10-26
---

Remove the replaced half-size ToA parts, update ROOM-KIT / CONTENT-KIT pointers, captures at 1920 and 1280. Also the dead key / reward path (owner OK'd dropping the key 2026-10-23: keys became runes, the server never sends `reward`). The half-size ToA removal is blocked by board-hd-07-boss-room and board-hd-08-animated (they still use those parts); the key path is not.

Acceptance criteria:
- [x] the dead key / reward path removed (`RoomView.reward`, `RewardKind`, the reward lane, `content_key_01` art + manifest + script, preview fixtures, tests, docs)
- [ ] no unused half-size ToA assets in the atlas
- [ ] lint + tests pass; docs point to `art/BOARD-HD.md`

2026-10-26: key / reward path removed (owner's pick). 711 tests, typecheck + lint of the changed files clean; default preview's chest room shows only the chest (/art/board-hd-09-no-key.png). Back to todo: the rest waits for board-hd-07 / board-hd-08 (they still use the half-size ToA parts).
