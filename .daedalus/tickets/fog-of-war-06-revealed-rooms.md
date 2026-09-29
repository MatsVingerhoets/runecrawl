---
title: Fog of war 6: revealed rooms under a darker veil instead of the mist
status: done
created: 2026-09-29
updated: 2026-09-29
---

Owner, 2026-09-29: rooms the team has been shown but not entered, and that are not next to the current room, no longer go under the mist. They get a darker veil than the neighbours instead. The mist only covers what was never shown. Spec: `art/FOG-OF-WAR.md` (fifth state REVEALED).

Acceptance criteria:
- [x] `fogCells` returns `revealed` for known, unvisited, non-adjacent rooms (tests); the mist field leaves them clear
- [x] Darker veil `FOG.revealedOpacity` (0.82) over the room + the near half of each corridor into it; labels stay visible under it
- [x] Transitions: revealed ↔ adjacent and adjacent / revealed → visible tween the veil (no mist rolling in when walking away)
- [x] Verified on `/` with free move (shots), spec + layering docs updated, tests + lint green

2026-09-29 — built and verified on `/` (the owner's own walk, 33 rooms): revealed rooms sit clear of the mist under the darker veil, labels readable; capture `/art/fog-revealed.png`. 123 tests.
