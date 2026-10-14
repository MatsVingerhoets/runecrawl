---
title: Build the master energy barrier in a real corridor
status: doing
created: 2026-10-14
updated: 2026-10-14
---

The one barrier every gate is derived from (spec `art/ROOM-KIT.md` §Barriers, owner 2026-10-14). Built and judged first, before any variant. Preview only, no gameplay. Owner 2026-10-14: RD may be used for barriers, so the master is an RD Pro take (untouched), not a text map.

Acceptance criteria:
- [x] master v2 (owner brief after the beam was rejected): `barrier_seal_01` 48 × 38, 24 frames at 12 fps, a translucent rippling seal filling the corridor wall to wall (`scripts/barrier-kit.mjs`); the RD beam takes → candidates
- [x] in a real vertical AND horizontal corridor (turned 90°): `/preview?scene=barrier`, captures `/art/barrier-seal-01.png` (1×), `-zoom3.png`, `-frames.png` (6 loop frames at 5×)
- [x] approved look = purple Gauntlet knot over a Ferox banded sheet, side view angled straight back with the knot squished 0.36, east mirrored (`scripts/barrier-kit.mjs` → `barrier_master_v/h_f000…239`)
- [x] sheet engulfs the knot (v 44 × 64), ragged top of flame tongues moving independently, darker purple RAMP
- [x] idle loop: two colour bands rising up the sheet in a seamless loop, the knot's fill breathing, the knot floating like the boss portal, lower and slower (0–2 px eased, a 2-s float, 16-fps steps); 240 frames at 60 fps, 4 s
- [x] owner approves the master look and idle motion ("this looks great", 2026-10-14); footprint / tones / timing written back into §Barriers
- [ ] dissolve (~500 ms) playable in the preview scene — built, 0.8 s (`barrier_master_<v|h>_x00…47`, owner: "a bit slower"; demoed every loop on /preview?scene=barrier), waiting for the owner's verdict
- [x] lint + tests green

2026-10-14: the teal-beam master (`barrier_master_01`) was rejected by the owner ("not at all what i was going for"). Waiting for their example image; the next master copies it.

2026-10-14: round 3 = four OSRS-style concepts (after https://oldschool.runescape.wiki/w/Barrier). The owner picked concept 2 (Gauntlet knot over a Ferox banded sheet); horizontal corridors show only the line, 12 px. Colour pick pending (`/art/barrier-concept-2-colours.png`).
