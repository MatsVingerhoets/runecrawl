---
title: Content kit 10: room-content rendering component
status: doing
created: 2026-09-28
updated: 2026-09-29
---

Blocked by: content-kit-02-entrance, content-kit-03-chest, content-kit-04-placement-rules, content-kit-09-label-ui. Grow `contentParts()` / `cell.content` into a data-driven content layer independent of the room shell: primary content asset, optional enemy, optional reward, UI label, optional interaction marker, e.g. `{ type: 'chest', sprite: 'content_chest_01', label: 'Chest', position: 'center' }`. Pure layout in `roomKit.ts`/`mazeLayout.ts`, drawn by a separate `RoomContent` container in the renderer.

Acceptance criteria:
- [x] Content config per room resolved in `mazeLayout` (kind + task → sprites + label) and unit-tested — `RoomContentConfig` / `resolveContent()` / `configParts()` in roomKit.ts, `cell.config` in mazeLayout; 5 tests
- [x] Renderer draws content in its own container above wear and below tokens; swapping a sprite name changes nothing in the shell — `roomContent()` in PixiBoard.tsx, separate from `roomCell()`
- [x] Anchor/scale from the placement rules; label from the label styling; positions identical across floor variants and wear levels — parts come from `slotRect()`, label/marker from the config
- [x] Supports entrance, chest (closed/open) and one enemy on `/preview`; plus the reward lane and the key sprite as the locked-door marker on corridors; lint + 105 tests green
