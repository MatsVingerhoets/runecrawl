---
title: Boss kit 2: processional floor path
status: done
created: 2026-09-29
updated: 2026-09-29
---

Part 2 of `art/BOSS-ROOM.md`: a subtle inlaid path (≈ 48 px wide) from the bottom wall to the dais, on the floor's own colours (two thin border lines, slightly different stone inside), mirror-symmetric. Blocked by: boss-kit-01-back-wall approved.

Acceptance criteria:
- [x] Authored on the floor palette; subtle at 1× (does not compete with the boss, label or tokens)
- [x] Placed in the real boss room; shots; owner approves (2026-09-29: "it looks good")

2026-09-29 — `boss_path_01` (48 × 304, `scripts/boss-kit.mjs`): opaque slabs in the floor tones, dark joint + lit inner edge borders, slab joints, a small inlaid lozenge in every other slab, mirrored speckle; centred from the back wall to the bottom wall (`BOSS_PATH_W`, test). The floor tile is now centred on the room axis (`tileRun` phase) so its seams sit symmetrically 40 px either side of the path. Capture `/art/boss-path-01.png`. Awaiting the owner.
