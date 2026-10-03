---
title: Show reward history to teams and the admin
status: doing
created: 2026-10-01
updated: 2026-10-03
---

**Goal:** Teams can see what their own team was rewarded, and the admin can see and filter every reward of the event to balance the pools.

**Description:** Owner brief 2026-10-01: reward probabilities are configurable, so the owner needs real data to tune them. `docs/DUNGEON-SYSTEMS.md` §5 `reward_log`, §10 feed. Players never learn other teams' items.

**Functional requirements:**
- Team history panel: own team only, newest first — time, source (monster, chest, boss place, scavenger …), pool, rarity, item, who answered, auto/manual, Lucky Coin / Greedy modifiers.
- Admin table, event-wide, filters: team, source, pool, rarity; pagination.
- Admin summary per pool: count per rarity vs configured weight (observed % next to expected %) to spot imbalance.
- CSV export for the admin table.
- Never leak another team's items: the player endpoint is scoped by the session's team, never by a query param.

**Technical notes:**
- Queries in `server/src/game/rewardLog.ts`: `teamRewardHistory(db, teamId, limit, before)`, `eventRewards(db, eventId, filters)`, `poolStats(db, eventId)`, all on `reward_log` (from `reward-02`, index (event_id, team_id)).
- Routes: `GET /api/game/rewards/history` (`server/src/game/routes.ts`, `requireUser`) and `GET /api/admin/events/:id/rewards` + `.../rewards.csv` (`server/src/admin/routes.ts`, admin guard).
- Expected % from `rulesFor(event)` (`sys-01`).
- Client: a history tab/drawer in `client/src/game/` and a table in `client/src/admin/AdminPage.tsx`.

**Dependencies:** Blocked by: `reward-02-pending-rewards`

Acceptance criteria:
- [ ] Player history shows only own-team rows (route test with two teams)
- [ ] Admin filters by team, source, pool and rarity return the right rows (route tests)
- [ ] Pool summary shows observed vs configured rarity %
- [ ] Non-admin gets 403 on the admin endpoints
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone) of both views

**Test scenarios:**
- Given team A and team B with rewards, when A's member calls the history endpoint, then no B rows appear, whatever query params are sent.
- Given 0 rewards, then both views show an empty state, not an error.
- Given an auto-resolved reward, then it shows as "auto" with no member name.
- Given a Lucky Coin reroll, then the history shows the final item and the admin view also shows the replaced one.
