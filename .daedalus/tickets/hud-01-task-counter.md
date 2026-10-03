---
title: Show the room task as a HUD counter
status: done
created: 2026-10-03
updated: 2026-10-03
---

Owner 2026-10-03: no text lists on the play screen — a retro game shows everything through its UI. First HUD part: the current room's task and progress ("Fishing bait 3/10") as a small pixel plaque in the hotbar row, replacing the panel's "You are in … Task: …" line. Part 1 of the HUD track (`hud-02` taps + reward glow, `hud-03` journal, `hud-04` retires the text panel); memory rule: one part at a time, owner approves in a real room.

Acceptance criteria:
- [x] A plaque next to the hotbar names the task's items and shows progress per requirement, updating live with the view
- [x] Rooms without a task (entrance, chest, cleared) show their state ("cleared", "chest") or nothing, never an empty box
- [x] Modified counts (Curse of Burden) show the effective count (orange)
- [x] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves the form (owner 2026-10-03: "i like the plaque")

**Mock-up 2026-10-03 (awaiting the owner's OK):** `client/src/game/hud.ts` (`taskLines`, `plaqueFor`, `shortTitle`), `Hud.tsx` (`TaskPlaque`), `.hud-row` wraps plaque + hotbar in `App.tsx`; Tiny5 plaque, slot height, title grey / counts gold / done green / modified orange. Captures `/art/hud-task-plaque.png` + `-phone` (3/10 Fishing bait counted live via Dink, then undone).
