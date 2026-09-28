---
title: Content kit 10: room-content rendering component
status: todo
created: 2026-09-28
updated: 2026-09-28
---

Blocked by: content-kit-02-entrance, content-kit-03-chest, content-kit-04-placement-rules, content-kit-09-label-ui. Grow `contentParts()` / `cell.content` into a data-driven content layer independent of the room shell: primary content asset, optional enemy, optional reward, UI label, optional interaction marker, e.g. `{ type: 'chest', sprite: 'content_chest_01', label: 'Chest', position: 'center' }`. Pure layout in `roomKit.ts`/`mazeLayout.ts`, drawn by a separate `RoomContent` container in the renderer.

Acceptance criteria:
- [ ] Content config per room resolved in `mazeLayout` (kind + task → sprites + label) and unit-tested
- [ ] Renderer draws content in its own container above wear and below tokens; swapping a sprite name changes nothing in the shell
- [ ] Anchor/scale from the placement rules; label from the label styling; positions identical across floor variants and wear levels
- [ ] Supports entrance, chest (closed/open) and one enemy on `/preview`; lint + tests green
