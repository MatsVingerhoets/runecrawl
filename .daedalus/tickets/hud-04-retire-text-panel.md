---
title: Retire the text panel from the play screen
status: done
created: 2026-10-03
updated: 2026-10-03
---

HUD track part 4 (owner 2026-10-03). Once `hud-01`…`hud-03` exist, `TextBoard` leaves the play screen: moves are board taps, errors go to the hero's bubble (already), the team list is the tokens, Dink setup moves behind a small menu button. The panel stays reachable for admins behind a dev checkbox ("text panel", default off) next to "reveal board". Blocked by: `hud-02-board-taps-and-reward-glow`, `hud-03-journal`.

Acceptance criteria:
- [x] The play screen is board + hero + hotbar + HUD; no `TextBoard` unless the admin toggle is on ("text panel", per browser, admins only)
- [x] Every action the panel offered is reachable in the game: move = room tap, key = hotbar key modal, chest = own-room tap (hud-02), door / portal = gate tap or own-room tap, reward = glowing bag (hud-02), take-out = item modal; a failed action shows as a toast line
- [x] Dink setup and RSN sit behind a "Setup" menu in the header
- [x] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves (owner 2026-10-03: "go" on the terms listed in chat)

**Done 2026-10-03.** `App.tsx`: `TextBoard` renders only for admins with the "text panel" checkbox (`rc-text-panel` in localStorage, default off); players get the no-event line and an error toast (`.toast-error`) instead of the panel's error paragraph; Dink setup moved from the page bottom into a header `details.menu` ("Setup"). Without the journal (`hud-03` dropped) the panel's lists have no home on purpose: rival actions = toast (incl. boss clears of other teams), own rewards = hero line + admin table, standings = `boss-reward-03` badge, hints = `sys-15` board marks. `Feed` / `RewardHistory` components live on inside the admin-only panel. Captures `/art/hud-play-screen.png` + `-phone`, `/art/hud-setup-menu.png`.
