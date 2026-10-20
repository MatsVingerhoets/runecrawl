---
title: Feed the legend: standing order, medals and the team hover card
status: todo
created: 2026-10-20
updated: 2026-10-20
---

Owner 2026-10-20: a legend row is just face + name (+ medal); hovering it shows a card (built in the mockup, `TeamTip` in `TeamLegend.tsx`) with the team's members and rooms completed across every labyrinth (owner dropped the character, end-boss and where-it-is lines). Open: a Tracking Rune sighting's "seen 3m ago" has no home since the plates and the card line went. It never names the boss or room, because that would give a rival's position away (owner 2026-10-20). Rows run in standing order, and a gold / silver / bronze medal marks a team that beat the end boss (`bossStandings`). This settles the form question in `boss-reward-03-placement-badge`.

Acceptance criteria:
- [ ] `TeamToken` (or the view) carries `roomsCompleted` and the member names (RSN, else display name) for every team, and nothing more (view test: no room, boss or labyrinth of a rival leaks)
- [ ] One shared `standings()` ranks teams: rooms cleared across every labyrinth until a team beats the end boss, then finish order first (unit tests: ties, finished teams, voided boss clears)
- [ ] Legend sorted by standing; no "you" tag, your own name underlined in its team colour (owner 2026-10-20); medals follow `bossStandings` and drop off for voided clears
- [ ] Live: a rival's clear updates their row without a reload (WS refresh)
- [ ] Typecheck, lint and the full suite pass; checked at 1280 and 1920
