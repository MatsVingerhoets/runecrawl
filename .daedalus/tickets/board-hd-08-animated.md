---
title: Quote and redo the animated ToA pieces in HD
status: doing
created: 2026-10-11
updated: 2026-10-27
---

Boss door frames, the Warden (idle + death parts) and the portal: priced separately before anything is spent. Blocked by: board-hd-07-boss-room.

Acceptance criteria:
- [ ] cost quote given and owner OK'd
- [ ] animations play at the same timing as now

2026-10-27: board-hd-07 done (wall B from RD row 96, its slab gate at the axis). Inputs for this ticket: the door frames must lift/open wall B's own gate (the old slab and open gate no longer match — /art/boss-door-check-v1.png); the brazier (`boss_brazier_03`, a still) needs its fire loop; the Warden idle + death parts and the portal as before. Quote first, nothing spent.

2026-10-27: owner: "lets continue" → started; quote (RD prices checked free, balance $6.73):
1. Exit door from wall B's slab gate — slab lift frames + open state scripted from the wall ($0); the old flare is dropped or redone later.
2. Brazier fire loop — free route first: hand-scripted flicker of the cut brazier's flame pixels ($0); RD `subtle_motion` 8 frames as fallback ($0.25 per take).
3. Warden in HD — today half-size (84 × 100 at 2×): one RD still ($0.18, room + old Warden as reference) + RD idle 8 frames ($0.14); death parts cut from the still by script ($0). ≈ $0.32 if the first takes land.
4. Portal — already native resolution (56 × 68 at 1×): no redo unless the owner wants it.
Awaiting the owner's pick / OK.
