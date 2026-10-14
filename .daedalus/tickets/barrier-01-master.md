---
title: Build the master energy barrier in a real corridor
status: doing
created: 2026-10-14
updated: 2026-10-14
---

The one barrier every gate is derived from (spec `art/ROOM-KIT.md` §Barriers, owner 2026-10-14). Built and judged first, before any variant. Preview only, no gameplay. Owner 2026-10-14: RD may be used for barriers, so the master is an RD Pro take (untouched), not a text map.

Acceptance criteria:
- [x] master = `barrier_master_01` 44 × 20 (RD Pro topdown take 1, $0.18; take 2 lost its energy to bg removal → candidates), in the atlas
- [x] in a real vertical AND horizontal corridor (turned 90°): `/preview?scene=barrier`, captures `/art/barrier-master-01.png` (1×), `-zoom3.png`
- [ ] idle pulse (tone steps) + sparks snapped to the grid; dissolve (~500 ms) playable in the preview scene
- [ ] owner approves the master; footprint / tones / timing written back into §Barriers
- [ ] lint + tests green

2026-10-14: the teal-beam master (`barrier_master_01`) was rejected by the owner ("not at all what i was going for"). Waiting for their example image; the next master copies it.
