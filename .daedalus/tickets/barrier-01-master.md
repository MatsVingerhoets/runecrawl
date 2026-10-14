---
title: Build the master energy barrier in a real corridor
status: doing
created: 2026-10-14
updated: 2026-10-14
---

The one barrier every gate is derived from (spec `art/ROOM-KIT.md` §Barriers, owner 2026-10-14). Built and judged first, before any variant. Preview only, no gameplay.

Acceptance criteria:
- [ ] `art/maps/barrier_master.pix` (tone indices, 22 × 8 authored) + a test palette, built by `pixmap.mjs` with checks
- [ ] 8× grid view beside the corridor band, then in a real vertical AND horizontal corridor (turned 90°) at 1× and 4×
- [ ] idle pulse (tone steps) + sparks snapped to the grid; dissolve (~500 ms) playable in the preview scene
- [ ] owner approves the master; footprint / tones / timing written back into §Barriers
- [ ] lint + tests green
