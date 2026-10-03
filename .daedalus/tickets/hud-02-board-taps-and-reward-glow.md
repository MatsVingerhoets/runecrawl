---
title: Open chests, doors and waiting rewards from the board and HUD
status: doing
created: 2026-10-03
updated: 2026-10-03
---

HUD track part 2 (owner 2026-10-03). The panel's buttons go into the game: tapping the chest in the current room opens it, tapping the great door / portal brings back its prompt, a HUD reward icon glows while an offer waits and reopens the RewardModal, armed items (Scavenger Bag, Greedy Hands) show as a small marker by the hotbar. Each board visual approved in a real room first. Blocked by: `hud-01-task-counter`.

Acceptance criteria:
- [ ] Tapping the chest sprite in the current room opens it (emptied chest: hero says so)
- [ ] Tapping the open great door / portal reopens the boss prompt after "Not yet"
- [ ] A glowing HUD icon shows while `pendingRewards` is non-empty and opens the modal; gone when answered
- [ ] Armed items show as a marker with a tooltip, not a text line
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves each part
