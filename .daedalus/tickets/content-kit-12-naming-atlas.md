---
title: Content kit 12: content naming and atlas integration
status: done
created: 2026-09-28
updated: 2026-09-29
---

Blocked by: content-kit-11-integration-scene. Production naming and packing for approved content: `content_entrance_01`, `content_chest_01`, `content_key_01`, `enemy_skeleton_01` …, `reward_bones_01`, `ui_marker_boss_01`; categories documented in `art/CONTENT-KIT.md`. Rejected takes go to `art/gen/candidates/`; old stand-ins (`stairs`, `chest_*`, `key_*`, mob sprites) leave the manifest together with room-kit-13.

Acceptance criteria:
- [x] Names deterministic, documented, no duplicates; manifest grouped by category (spec §6; manifest ordered floors → walls → corners → doors → corridors → wear → content → enemies → plate chrome)
- [x] Approved sprites in the atlas via `npm run art:build`; rejected/experimental assets referenced nowhere in production code (candidates/ only; 47 stale entries + 30 PNGs removed)
- [x] Renderer resolves every content sprite from data (`mazeLayout` config / task mapping), not hardcoded names — stand-in fallbacks removed from the roles
