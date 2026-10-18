---
title: Room kit 13: naming, atlas packing, cleanup
status: done
created: 2026-09-28
updated: 2026-09-29
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-12-special-rooms. Consistent names and dimensions, corridor assets named per the spec (`corridor_*`, `overlay_corridor_*`), unused old tiles (floor, wall_h, wall_bricks, decor_*, overlay_*, room_base) removed from `art/manifest.json` and `art/gen/`, usage documented.

Acceptance criteria:
- [x] Manifest lists only kit assets + markers/props still used; `npm run art:build` clean (105 frames: 21 kit + 77 wear + 4 content + 1 enemy + 2 win chest)
- [x] `art/ROOM-KIT.md` documents how each asset is used in PixiJS ("Asset usage"); Kenney sheet + licence + index page gone; the 0x72 sheet stays only for the `hero_*` tokens until team-characters-roster (documented)
