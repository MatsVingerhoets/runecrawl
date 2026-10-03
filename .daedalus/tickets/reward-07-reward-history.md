---
title: Show reward history to teams and the admin
status: done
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
- [x] Player history shows only own-team rows (route test with two teams)
- [x] Admin filters by team, source, pool and rarity return the right rows (route tests)
- [x] Pool summary shows observed vs configured rarity %
- [x] Non-admin gets 403 on the admin endpoints
- [x] Verified with daedalus-browse screenshots (desktop + 390 px phone) of both views

**Test scenarios:**
- Given team A and team B with rewards, when A's member calls the history endpoint, then no B rows appear, whatever query params are sent.
- Given 0 rewards, then both views show an empty state, not an error.
- Given an auto-resolved reward, then it shows as "auto" with no member name.
- Given a Lucky Coin reroll, then the history shows the final item and the admin view also shows the replaced one.

**Notes (2026-10-03):**
- Server: `server/src/game/rewardHistory.ts` — `teamRewardHistory` (own team, newest first, `before` pages back), `eventRewards` (filters team / source / pool / rarity, page + pageSize, team names, member display names, Lucky Coin `rerolled` from `item_events.detail.reroll`), `eventRewardsAll` + `rewardsCsv` (RFC 4180, items joined with `;`, cap 5000), `poolStats` / `poolStatsFrom` (observed share vs normalised `rarityWeights`; **Monster Room rolls only** — boss places and Scavenger extras carry a fixed rarity), `parseFilters` (unknown pool / rarity values are dropped, never sent to SQL).
- Routes: `GET /api/game/rewards/history?limit&before` (session team only; `?team=` is ignored), `GET /api/admin/events/:id/rewards?team&source&pool&rarity&page&pageSize` → `{ rows, total, page, pageSize, stats }`, `GET /api/admin/events/:id/rewards.csv` (same filters, `content-disposition: attachment`).
- Client: `RewardHistory.tsx` — "Your rewards (n)" collapsed under the feed, fetched when opened and refreshed while open on every `rev` change; lines from `historyLine` ("Shield (rare) — Buff pool, taken by Alice", "bronze key — found", "… resolved itself", modifiers after `·`), rarity-coloured. Admin: `RewardsPanel` in `AdminPage.tsx` — four filter selects, Download CSV link (same filters), table with Notes (offered alternatives, rerolls, modifiers), pager (25 / page), "Pool balance" table (observed / expected per rarity, highlighted when off by >15 points with ≥10 rewards); the table scrolls inside its box on phones.
- Tests: `server/src/game/rewardHistory.test.ts` (pure stats + CSV quoting; API: empty states, own-team scoping with a foreign `?team=`, auto row without a name, 401/403, filters, unknown filter value, paging, CSV with the reroll), `client/src/game/rewardText.test.ts` (`historyLine`).
- Captures: `/art/reward-history.png` + `-phone`, `/art/reward-history-admin.png` + `-phone`.
- Owner note: the sabotage pool's dev weights show as 0 % / 0 % / 92 % / 8 % — that is the configured `rarityWeights`, worth a look when tuning.
