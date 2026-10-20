---
title: Add rooms completed, standing order and medals to the legend
status: todo
created: 2026-10-20
updated: 2026-10-20
---

Every legend row shows "7 rooms completed": rooms cleared across every labyrinth, with no time (owner 2026-10-20: "x time ago" read like "last online"). It never names the boss or room, because that would give a rival's position away (owner 2026-10-20). Rows run in standing order, and a gold / silver / bronze medal marks a team that beat the end boss (`bossStandings`). This settles the form question in `boss-reward-03-placement-badge`.

Acceptance criteria:
- [ ] `TeamToken` (or the view) carries `roomsCompleted` for every team, and nothing more (view test: no room, boss or labyrinth of a rival leaks)
- [ ] One shared `standings()` ranks teams: rooms cleared across every labyrinth until a team beats the end boss, then finish order first (unit tests: ties, finished teams, voided boss clears)
- [ ] Legend sorted by standing; no "you" tag, your own name underlined in its team colour (owner 2026-10-20); medals follow `bossStandings` and drop off for voided clears
- [ ] Live: a rival's clear updates their row without a reload (WS refresh)
- [ ] Typecheck, lint and the full suite pass; checked at 1280 and 1920
