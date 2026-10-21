---
title: Task card checklist: the drops that counted and who got them
status: done
created: 2026-10-21
updated: 2026-10-21
---

Owner 2026-10-21 picked look C of the task-card mockup (`/preview?scene=taskdrops`, `TaskDropsMock.tsx`): under a task line like "Zulrah uniques 3/4", one ticked row per drop that counted ("Serpentine visage · TheMatss") and an empty box "1 more to go". Only drops that counted towards the current attempt; own team only. Replaces the old latest-drops list for players (its removal is part of `layout-04-cleanup`).

Acceptance criteria:
- [x] The view carries the current attempt's counted drops (item, quantity, member name) for the plaque's tracker (room task, fight or crypt run): the team's newest counted drops in its room, taken until they add up to the live progress, so a left-and-reentered room shows only the new attempt (DB test, including an undone drop and a previous attempt)
- [x] The task card shows the checklist under each line that needs a few drops (count ≤ 6, no points); bigger counts keep just the count line
- [x] A rival's drops never show; nothing for a scouted (hovered) room
- [x] Typecheck, lint and the full suite pass (697 tests); checked at 1280 and 1920 in the layout preview and at 1280 on the live screen ("1 more to go" under "7 items 0/1")

Built 2026-10-21: `attemptDrops` (shared/src/game/taskDrops.ts), `taskDrops` (server/src/game/teamDrops.ts), `TeamView.taskDrops`, `TaskLine.checklist` + `DropChecklist` (client/src/game/hud.ts, Hud.tsx). A multi-item line still reads "4 items 3/4": tasks have no name for an item group yet.

Owner approved the preview 2026-10-21 ("that is so good"). Only the live-screen capture is left (after a workspace restart).

2026-10-21: back to todo while `layout-04-cleanup` runs (one ticket in doing); only the live-screen capture is left, after a workspace restart.

2026-10-21: done. The live check found a real bug: `.hud-group:has(.hud-checklist)` froze the headless browser on the live screen (the preview was fine); now `.play-task .hud-group { align-self: stretch }`.
