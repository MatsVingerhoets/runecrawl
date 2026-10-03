---
title: Retire the text panel from the play screen
status: doing
created: 2026-10-03
updated: 2026-10-03
---

HUD track part 4 (owner 2026-10-03). Once `hud-01`…`hud-03` exist, `TextBoard` leaves the play screen: moves are board taps, errors go to the hero's bubble (already), the team list is the tokens, Dink setup moves behind a small menu button. The panel stays reachable for admins behind a dev checkbox ("text panel", default off) next to "reveal board". Blocked by: `hud-02-board-taps-and-reward-glow`, `hud-03-journal`.

Acceptance criteria:
- [ ] The play screen is board + hero + hotbar + HUD; no `TextBoard` unless the admin toggle is on
- [ ] Every action the panel offered is reachable in the game (checked one by one: move, key, chest, door, reward, take-out)
- [ ] Dink setup and RSN sit behind a menu button
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves
