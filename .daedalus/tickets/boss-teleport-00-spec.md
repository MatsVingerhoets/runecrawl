---
title: Boss teleport 0: spec the standalone boss room and the teleport
status: todo
created: 2026-09-29
updated: 2026-09-30
---

Owner, 2026-09-29: the boss room becomes a standalone, bigger room in the same kit theme, reachable only through a teleport hidden somewhere in the maze, so teams can't just rush right to find the boss. Write the rules + look into `art/BOSS-ROOM.md` and confirm the open choices with the owner before tickets 1–5 start.

Proposed defaults (owner to confirm the rest): teleport = its own room kind, no task, **placement answered (owner, 2026-09-30): along the far end of the board — a random row in the last (right-hand) column, deterministic per seed, so a team has to cross the whole labyrinth and can't get lucky finding it early** (replaces the old "never in the right-hand columns" default); used with a "Use teleport" action (not on entry); follows the fog rules (seen when next to it, gone out of view); boss room always shown in the alcove spot (name + "?"), ≈ 2 × 2 cells, boss ≈ 2× enemy size; a return teleport back to the teleport room; beating the boss still leads to the next labyrinth.

Acceptance criteria:
- [ ] `art/BOSS-ROOM.md` written: rules, size/position, fog behaviour, what the server may send
- [ ] Every open choice answered by the owner and recorded in DECISIONS.md
- [ ] Tickets 1–5 amended to the agreed rules
