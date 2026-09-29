---
title: Marker kit 1: one-way passage marker on the kit palette
status: done
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/CONTENT-KIT.md` (`ui_marker_*` category, same density / palette / outline rules). The one-way arrow on corridors is still a bright yellow triangle with a black stroke drawn in code — the last chrome inside the maze that is off-palette. Replace it with an authored sprite `ui_marker_oneway_01` (bone beige on the joint-brown outline, 10×9 authored) rotated per direction (exact 90° steps), on the corridor centre like the key marker.

Acceptance criteria:
- [x] `ui_marker_oneway_01` authored (`scripts/marker-kit.mjs`), `content-check` PASS, in the manifest + atlas + gallery (114 frames)
- [x] Renderer draws the sprite instead of the Graphics triangle, rotated by the edge direction; sits below the key label when the door has one; no other change
- [x] Reviewed on `/preview` (fixture: Cave slimes → Hill giants is one-way east) at 1× and 2×; approved by the owner 2026-09-29
