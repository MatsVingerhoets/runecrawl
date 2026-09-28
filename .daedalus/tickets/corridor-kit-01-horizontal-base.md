---
title: Corridor kit 1: horizontal corridor base
status: done
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md` Corridors. Blocked by: room-kit-08-single-room-prototype. `corridor_horizontal_01.png` (24×40 authored → 48×80): 16px sandstone wall band top and bottom, 48px floor of the room's flagstone family between them; flat orthographic, mostly empty, subtle wear only. Generated with the kit palette as `input_palette` (`rd_tile__single_tile` or `rd_pro__topdown` with the floor as reference).

Acceptance criteria:
- [x] Built from the wall masonry + floor (`art/PROMPTS.md` batch 7, free), in the atlas at scale 2
- [x] Floor rows line up with the room doorway (piece y 18–62 = the door passage); walls match the room wall bands; no perspective, no props (tested in `roomKit.test.ts`)
- [x] Shown between two rooms on the board; owner approves (2026-09-28: "looks good continue")
