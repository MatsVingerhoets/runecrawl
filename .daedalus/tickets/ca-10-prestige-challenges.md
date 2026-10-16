---
title: Add Prestige Challenges
status: done
created: 2026-10-01
updated: 2026-10-16
---

**CLOSED 2026-10-16, not built (owner: "i tought we already finished this").** Prestige IS the Hall's Prestige difficulty (ca-06/07): a random prestige CA (Showboating or It's Dark Down Here), 1 legendary. There is no separate event-wide prestige list, announcement or badge. Everything below is the old plan, kept for history only.

**Goal:** An event-wide list of Prestige Challenges that any team may complete once each for exceptional rewards, announced to every team, and never required for anything.

**Description:** Owner brief 2026-10-01: e.g. Doom of Mokhaiotl delve 16; completely optional, never mandatory, never randomly required by Blood Contract, never an ordinary Monster Room task; rewards reflect the extreme difficulty. `docs/DUNGEON-SYSTEMS.md` §8 Contexts (Prestige), Tier rewards, §10 announcements.

**Functional requirements:**
- Prestige list = enabled CAs with context `prestige` (registry `ca-01`, tier `prestige`); shown event-wide, not tied to a room or labyrinth.
- Each team may earn each prestige CA once; `rules.ca.prestige.firstTeamOnly` (dev false) — when true, only the first team gets the reward, later teams see "claimed by <team>".
- Completion (any detection mode, `ca-03`, tracked anywhere) → prestige rewards from `ca-02` (guaranteed Legendary + bonus roll + badge, or the CA's `rewardOverride`: unique reward, open major shortcut, reveal dungeon info).
- Announcement to every team in the event feed (`sys-11`): team, CA name, reward kind (item identity hidden from rivals); badge on the team's name plate.
- Never used as Monster Room task, Monster bonus, Blood Contract task or Trial task, never on a required route; Hall Trial III may use a prestige CA that also has context `hall`.
- UI clearly distinct: prestige frame and colour, badge icon, "Optional — Prestige" label; panel lists each CA with activity, expected time, reward, detection hint (one-time unlock note), and per-team state.

**Technical notes:**
- Selector `prestigeChallenges(rules)` in `shared/src/game/ca.ts`; completion handler in the `sys-10` router; badge in `TeamState.ca.badges` (`ca-02`).
- Pool guards: `contract-01-task-pool`, `room-types-12-trial-chamber-engine` and the Monster task pool filter out every activity/CA with context `prestige`; enforced by a validator test, not by convention.
- Feed entry built from `ca_completions` (`ca-03`), event-wide; name plate badge in `client/src/game/PixiBoard.tsx` next to the existing plates; panel `client/src/game/PrestigePanel.tsx`.

**Dependencies:** Blocked by: `ca-01-registry`, `ca-02-tiers-and-rewards`, `ca-03-detection`, `sys-11-event-feed`

Acceptance criteria:
- [ ] Validator test: no prestige CA or its tasks appear in Monster task, Monster bonus, contract or trial pools across 200 seeds
- [ ] A completion grants the prestige reward once per team; a second completion by the same team grants nothing
- [ ] Every team's feed shows the announcement; the team plate shows the badge after reload
- [ ] `firstTeamOnly: true` → second team sees "claimed", no reward (test)
- [ ] Prestige panel visually distinct; verified with daedalus-browse screenshots (desktop + 390 px phone), console clean

**Test scenarios:**
- Given a team that ignores every prestige challenge, then it can finish every labyrinth and the boss normally.
- Given It's Dark Down Here is a `ca-unlock` CA a member already owns, then the panel shows the one-time hint and the manual-proof option.
- Given two teams completing the same prestige CA, then both are rewarded and both are announced (dev default).
- Given an admin undoes a prestige completion, then the badge is removed and the feed shows the correction.
