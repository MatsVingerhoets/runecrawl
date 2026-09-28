---
title: Room kit 13: naming, atlas packing, cleanup
status: todo
created: 2026-09-28
updated: 2026-09-28
---

Spec: `art/ROOM-KIT.md`. Blocked by: room-kit-12-special-rooms. Consistent names and dimensions, corridor assets named per the spec (`corridor_*`, `overlay_corridor_*`), unused old tiles (floor, wall_h, wall_bricks, decor_*, overlay_*, room_base) removed from `art/manifest.json` and `art/gen/`, usage documented.

Acceptance criteria:
- [ ] Manifest lists only kit assets + markers/props still used; `npm run art:build` clean
- [ ] `art/ROOM-KIT.md` documents how each asset is used in PixiJS; old 0x72/Kenney sheets gone
