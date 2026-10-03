---
title: Show the room task as a HUD counter
status: doing
created: 2026-10-03
updated: 2026-10-03
---

Owner 2026-10-03: no text lists on the play screen — a retro game shows everything through its UI. First HUD part: the current room's task and progress ("Fishing bait 3/10") as a small pixel plaque in the hotbar row, replacing the panel's "You are in … Task: …" line. Part 1 of the HUD track (`hud-02` taps + reward glow, `hud-03` journal, `hud-04` retires the text panel); memory rule: one part at a time, owner approves in a real room.

Acceptance criteria:
- [ ] A plaque next to the hotbar names the task's items and shows progress per requirement, updating live with the view
- [ ] Rooms without a task (entrance, chest, cleared) show their state ("cleared", "chest") or nothing, never an empty box
- [ ] Modified counts (Curse of Burden) show the effective count
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves the form
