---
title: Team legend beside the board
status: done
created: 2026-10-20
updated: 2026-10-20
---

Owner 2026-10-20: the name plate over each character hid the room's enemy and content. The team names move to a legend column beside the board; characters stand on a ring in their team colour. Follows team-characters-roster.

Acceptance criteria:
- [x] No name plates on the board; every character stands on a ring in its team colour (own team too, no gold)
- [x] Legend column left of the board: one row per team, the character's face, the team name; own team first, marked "you"
- [x] A row is lit while that team's character is on screen and dimmed while out of view (`visibleTicker` → `onShown`)
- [x] Tracking Rune sightings show "seen …" in their row; the speech bubble still stands over the hero's head
- [x] Characters stand centred on their ring (per-character feet anchor `cx`)
- [x] Typecheck, lint and the full vitest suite pass; checked at 1280 on /preview?scene=hotbar, scene=content&heroes=1 and scene=heroes
