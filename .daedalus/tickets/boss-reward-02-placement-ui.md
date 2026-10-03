---
title: Announce boss placements to every team
status: doing
created: 2026-10-01
updated: 2026-10-03
---

**Goal:** Every team sees who cleared each dungeon boss and in which place, and the clearing team gets its placement reward revealed.

**Description:** Owner brief 2026-10-01: boss placements need UI and notifications. `docs/DUNGEON-SYSTEMS.md` §10 board-wide announcements, §6 Boss placement. Places are public; the reward item stays private to the winning team.

**Functional requirements:**
- Board-wide feed entry for every team: "Team X cleared Tombs of Amascut — 1st, Legendary" (place + rarity, never the item id).
- Placement badge (1st / 2nd / 3rd) on the boss room and/or the team's name plate once cleared; voided clears drop their badge.
- Per-labyrinth standings: list of teams in clear order with time, reachable from the board UI.
- The clearing team sees its reward through the `reward-03` panel, titled "1st place — Legendary reward".
- Everything restores after reload from `boss_clears` (no client-only state); a reconnect shows the truth.

**Technical notes:**
- Feed entries built from `boss_clears` by the event feed (`sys-11`), board-wide scope, in `TeamView.feed`.
- Add `bossStandings: Record<LabyrinthId, { team, place, at }[]>` to `TeamView` in `shared/src/game/view.ts`, filled in `viewForTeam` (`server/src/game/service.ts`); only team name/colour, place, time.
- Badge drawing in `client/src/game/PixiBoard.tsx` via the content kit, owner approves one part at a time (memory: board visuals rule).
- Labyrinth display names from the board (`Labyrinth.name`).

**Dependencies:** Blocked by: `boss-reward-01-placement-order`, `sys-11-event-feed`

Acceptance criteria:
- [ ] A clear produces one feed entry on every team's view, without the item name
- [ ] Badge and standings show the right places; voided clears disappear from both
- [ ] The winner's reward panel shows the placement title and the offer
- [ ] Reload and WS reconnect restore feed, badges and standings
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves

**Test scenarios:**
- Given team A cleared 1st, when team B loads the board, then B sees the feed line and A's badge but not A's item.
- Given two near-simultaneous clears, then both teams' views show the same order as `boss_clears`.
- Given an admin voids A's clear, then badges and standings update on the next refresh; places of others are unchanged.
- Given a 4th team clears (no reward), then the feed shows "4th" without a rarity.
