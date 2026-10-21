---
title: Feed the legend: standing order, medals and the team hover card
status: done
created: 2026-10-20
updated: 2026-10-21
---

Owner 2026-10-20: a legend row is just face + name (+ medal); hovering it shows a card (built in the mockup, `TeamTip` in `TeamLegend.tsx`) with the team's members and rooms completed across every labyrinth (owner dropped the character, end-boss and where-it-is lines). A Tracking Rune sighting's age shows as a small "Seen 12m ago" over the ghost on the board (owner 2026-10-21; not in the card). It never names the boss or room, because that would give a rival's position away (owner 2026-10-20). Rows run in standing order, and a gold / silver / bronze medal marks a team that beat the end boss (`bossStandings`). This settles the form question in `boss-reward-03-placement-badge`.

Acceptance criteria:
- [x] `TeamToken` carries `roomsCompleted`, `members` (RSN, else display name, else username) and `finishPlace` for every team, and nothing more (`tokens.test.ts`: a hidden rival keeps only these + its public stats, `room ''`; `server/src/game/legend.test.ts` against the DB)
- [x] One shared `compareStanding()` (`shared/src/game/standings.ts`) ranks teams: rooms cleared across every labyrinth until a team beats the end boss, then finish order first (unit tests: ties, finished teams; voided clears are dropped by the server query, DB test)
- [x] Legend sorted by standing; no "you" tag, your own name underlined in its team colour (owner 2026-10-20); medals follow the end boss's clears (`finishPlace`) and drop off for voided clears
- [x] Live: a rival's clear updates their row without a reload (WS refresh) — every game action, Dink drop and admin change already broadcasts `update`; the client refetches the tokens
- [x] Typecheck, lint and the full suite pass (690 tests); checked at 1280 (mockup + live) and 1920 (mockup)

Built 2026-10-21; owner approved ("yea thats better", after the ghost label went to 12 px; then 14 px).
