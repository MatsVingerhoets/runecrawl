---
title: Show the team's latest drops in a HUD panel
status: doing
created: 2026-10-03
updated: 2026-10-03
---

Owner brief 2026-10-03, full spec in `docs/TEAM-ACTIVITY-PANEL.md`: a compact, generic (theme-free) HUD panel under the hotbar with two sections; this ticket builds the frame and the left section — the current team's latest tracked drops (player, item, boss / activity, relative time, icon when available, rarity accent), newest first, live, own team only. Part 2 (`team-panel-02-active-effects`) fills the right section. Keep it visually secondary to the board and the task plaque.

Technical notes: drops come from the `drops` table (Dink, `status = 'counted'`), scoped by the session's team like `/api/game/rewards/history`; store the Dink `extra.source` (boss / activity name) on the drop if it is not kept yet (check `dropSource` in `server/src/db/schema.ts` → migration). Filtering lives in rules (`rules.dropFeed: { maxVisible, showUniquesOnly, showTaskRelevant, showCommonDrops }`, validated in `shared/src/game/rules.ts`), applied server-side; the client renders `TeamView.recentDrops` (or a dedicated route) and refreshes on the existing WS nudge — no new polling. Data shape per spec: `{ id, teamId, playerId, playerName, itemId, itemName, sourceId, sourceName, timestamp, rarity }`. Component `client/src/game/TeamPanel.tsx` in the `.hud-row` area; side by side ≥ 560 px, stacked below; list scrolls inside, never the page.

Acceptance criteria:
- [ ] Each entry shows player, item, source and relative time; newest first; ~6 visible, configurable; older entries reachable by scroll / expand
- [ ] Filtering follows `rules.dropFeed`, nothing hardcoded in the UI; a route test proves another team's drops never appear, whatever the query
- [ ] A teammate's Dink drop appears without a reload (existing live refresh)
- [ ] Generic retro style, dark neutral panel, no theme decoration; the board keeps its size
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves the form before part 2 fills the right section
