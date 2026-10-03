---
title: Announce boss placements to every team
status: done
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
- [x] A clear produces one feed entry on every team's view, without the item name
- [x] Badge and standings show the right places; voided clears disappear from both (standings done; the badge moved to `boss-reward-03-placement-badge`, owner's pick)
- [x] The winner's reward panel shows the placement title and the offer
- [x] Reload and WS reconnect restore feed, badges and standings (feed + standings; the badge is not built yet)
- [x] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves (owner 2026-10-03: "this looks good")

**Test scenarios:**
- Given team A cleared 1st, when team B loads the board, then B sees the feed line and A's badge but not A's item.
- Given two near-simultaneous clears, then both teams' views show the same order as `boss_clears`.
- Given an admin voids A's clear, then badges and standings update on the next refresh; places of others are unchanged.
- Given a 4th team clears (no reward), then the feed shows "4th" without a rarity.

**Notes (2026-10-03, built live with the owner's team):**
- Feed: `bossFeedEntry` (shared `feed.ts`) — "Your team / Team X cleared Tombs of Amascut: 1st, Legendary reward." (4th and later: "…: 4th." with no rarity); the server's `feedForTeam` merges every non-voided `boss_clears` row board-wide; the item id never appears. Live check: a 4th clear showed "Your team cleared Tombs of Amascut: 4th." and went straight to the door prompt.
- Standings: `TeamView.bossStandings` (`BossStanding[]`, per boss room: name, clears in place order with team name / colour / time) built by `bossStandings()` in server `feed.ts`; the panel shows "Boss clears: Tombs of Amascut — 1st Team X (7m ago)" (`TextBoard.tsx`, `.standings`). Voided rows are excluded (partial unique index, migration 0009).
- Winner's modal: title "1st place!" / "2nd place!" / "3rd place!", ask "Your 1st-place reward for the boss. Take it?". It is **held** for the boss death + door sequence (`holdsForBossSequence`, `BOSS_REWARD_HOLD_MS` = door sequence + 400 ms) while the panel shows "Claim your reward…"; the **door prompt ("The boss is defeated!") waits until the reward is answered** — otherwise the two dialogs fought for the screen. On reload the offer opens at once (no sequence to wait for).
- Captures: `/art/reward-boss-held.png`, `/art/reward-boss-opened.png` + `-phone`, `/art/reward-boss-door.png` (Take it → "A Boss Locator! Into the bag." → door prompt), `/art/reward-boss-standings.png` + `-phone`.
- Edge: an admin undo of the clearing drop **after the team has walked on** changes nothing (existing rule: undo recomputes the current room only), so the place stands — the admin voids by hand if needed. Flag for the owner.
- Open: the **placement badge on the boss room** (board visual) — propose the sprite first, build after the owner's OK (memory rule). Everything else in this ticket is done.

**Closed 2026-10-03:** owner approved the feed line, standings and modal flow ("this looks good"). The boss-room badge is split off as `boss-reward-03-placement-badge` (todo, waits for the owner's sprite pick).
