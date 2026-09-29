---
title: Boss kit 5: two braziers flanking the dais
status: done
created: 2026-09-29
updated: 2026-09-29
---

Part 5 of `art/BOSS-ROOM.md`: a bronze-brown bowl seen from above with 3–4 ember pixels (faded red), no glow halo; one either side of the dais. Optional later: a 2–3 frame ember flicker. Blocked by: boss-kit-04.

Acceptance criteria:
- [x] Authored from kit + bronze tones; embers are the only warm light in the room
- [x] Placed symmetrically; shots; owner approves (2026-09-29: "they look good!")

2026-09-29 — `boss_brazier_01` (32 × 32, `scripts/boss-kit.mjs`): stone plinth like the pillars', round bowl with a muted-bronze rim (content-kit metal row, lit upper-left), dark coals, four `#a53f2a` embers, no glow; `BOSS_BRAZIERS` 24 px either side of the dais at its mid-height (test: symmetric, clear of dais and pillars). Captures `/art/boss-braziers-01.png`, `-x3.png`. Awaiting the owner.

2026-09-29 — animated on the owner's ask: 4-frame fire loop (`boss_brazier_01`, `_f1…_f3`, `scripts/boss-kit.mjs`) at 5 fps (`BRAZIER_FRAMES`, `BRAZIER_FPS`), the two braziers two frames apart; `Part.frames/fps/phase` + an `AnimatedSprite` in `partSprite()`. Embers shift / pulse between `#a53f2a` and `#6a512e`, a small flame tongue with a `#896a3e` tip at most, no glow. Frames strip `/art/boss-brazier-frames.png`; verified playing in the browser (frames advance, both playing, out of step).
