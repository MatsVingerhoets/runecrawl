---
title: Boss teleport 0: spec the standalone boss room and the teleport
status: done
created: 2026-09-29
updated: 2026-09-30
---

Owner, 2026-09-29: the boss room becomes a standalone, bigger room in the same kit theme, reachable only through a teleport hidden somewhere in the maze, so teams can't just rush right to find the boss. Write the rules + look into `art/BOSS-ROOM.md` and confirm the open choices with the owner before tickets 1–5 start.

Proposed defaults (owner to confirm the rest): teleport = its own room kind, no task, **placement (owner, 2026-09-30): A — a random room among the ~25 % farthest from the start by walking distance (measured WITHOUT locked doors), usable as soon as it is found (no dormant portal). Locked doors + keys are optional, never required to reach the portal: behind them a treasure room or a shortcut toward the portal (first version, owner 2026-09-30: treasure, shortcut, lookout, mimic — ticket `locked-rooms-01-rules`); the number of doors scales with the board size. Board dimensions may vary (owner idea, open), so the rule must not depend on a fixed grid**; used with a "Use teleport" action (not on entry); follows the fog rules (seen when next to it, gone out of view); boss room always shown in the alcove spot (name + "?"), ≈ 2 × 2 cells, boss ≈ 2× enemy size; a return teleport back to the teleport room; beating the boss still leads to the next labyrinth.

Owner answers, 2026-09-30:
- **Teleport use:** entering the teleport room asks the team whether to use it to go to the boss (yes / not now); no separate always-on action needed.
- **Boss room:** always drawn on the board but blacked out exactly like unvisited (hidden) rooms until the team teleports in.
- **After the boss:** clearing the boss room makes a big, impressive door appear with the question whether to continue to the next labyrinth.
- **Board shapes:** not squares; three hand-designed layouts for this event (L-shapes etc.), same for every team, no difficulty progression between them; random layouts maybe later (ticket `board-layouts-01`).
- **No way back (owner, 2026-09-30):** once a team teleports to the boss it is committed — no return portal. The teleport prompt must say so.

Acceptance criteria:
- [x] `art/BOSS-ROOM.md` written: rules, size/position, fog behaviour, what the server may send
- [x] Every open choice answered by the owner and recorded in DECISIONS.md
- [x] Tickets 1–5 amended to the agreed rules
