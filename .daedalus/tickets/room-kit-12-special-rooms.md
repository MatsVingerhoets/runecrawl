---
title: Room kit 12: special-room overlays
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-11-maze-connectivity. Start, boss, chest, key and encounter rooms get overlay slots / markers as content layers; nothing baked into floor or wall assets.

Acceptance criteria:
- [x] Special rooms render through the overlay slot without changing the base parts — 2026-09-28: `CONTENT_SLOT` (32×32 in the clear centre) + `contentParts()` in roomKit.ts (start → stairs, chest → closed/opened chest; task rooms wait for cell-task-illustrations; boss = alcove; keys = edge markers), wired through `mazeLayout` (`cell.content`), tested
- [x] Existing START HERE / boss / win chest chrome stays as plate chrome (outside the grid, not a room) — unchanged in the ticket-11/12 screenshots the owner reviewed; the slot's stand-in sprites are replaced by the content-kit epic (owner started it 2026-09-28)

2026-09-28: owner asked whether the slot content is final — no: the slot is the design, the `stairs` / `chest_*` sprites are stand-ins from the pre-kit batches. Their replacement is the **content-kit-01…12** epic (`art/CONTENT-KIT.md`); this ticket closes on the mechanism + chrome screenshot only.
