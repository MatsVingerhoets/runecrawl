---
title: Show a per-team event feed and notifications
status: doing
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Each team sees what happened to it (item used on you, blocked, reflected, rewards, boss places) in a feed that survives reload, plus short notifications when it happens.

**Description:** Owner brief 2026-10-01: sabotage, protections and rewards must be felt by both teams. `docs/DUNGEON-SYSTEMS.md` §10 defines `TeamView.feed` from `item_events` / `reward_log` / `boss_clears` and board-wide announcements; §4 says what each team may learn.

**Functional requirements:**
- `TeamView.feed`: the last `rules.feed.size` (dev default 20) entries that concern the team, newest first: `{ id, at, kind, text, item?, outcome?, byTeam? }`.
- Sources: `item_events` (own uses, uses on the team, outcomes), `reward_log` (once `reward-*` lands), `boss_clears` (once it exists); missing tables are skipped, not errors.
- Respect §4: the attacker shows only if `rules.hostile.revealAttacker`; third teams get nothing; a blocked attack does not tell the attacker what blocked it unless the spec says so.
- Board-wide announcements (boss placements, prestige CA completions) appear in every team's feed.
- Client: a toast for a new entry that came from another team (sabotage, announcement); a feed panel (collapsible list) under the board, never over it (owner rule).
- Your own action *results* (what the server answered) talk through the hero speech bubble (existing `drawSpeech` / `Speech` in `hotbarUse.ts`), not a toast. Questions and confirms are never in the bubble: every item use goes through the item modal (owner 2026-10-02).
- Feed entries are read from the database on every view build, so a reload or reconnect shows the same feed.

**Technical notes:**
- `server/src/game/feed.ts`: `feedForTeam(db, eventId, teamId, rules)`; called from `viewForTeam` in `service.ts`. Index `item_events (event_id, target_team_id, created_at)` and `(event_id, team_id, created_at)`.
- `shared/src/game/view.ts`: `FeedEntry` type, `TeamView.feed`.
- Client: new `client/src/game/Feed.tsx` + toast; `useGame.ts` compares feed ids to fire toasts only for unseen entries (last seen id in memory; first load does not toast).
- Text strings per item from the registry (`sys-02`) so items do not need custom feed code.

**Team control (sys-16, owner 2026-10-01):** entries name the member who acted ("Ben used Swap Stone on Red", "Anna moved to Hill giants"): `item_events.user_id` is already stored; moves need an actor too (add a small `team_actions` log or a `by` on the feed source).

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`

Acceptance criteria:
- [ ] `feed.test.ts`: target sees "Team X used Curse of Burden on you — blocked by your Shield"; with `revealAttacker` false the team name is absent; a third team sees nothing
- [ ] Feed survives reload: `GET /api/game` after a use returns the entry (routes test)
- [ ] Toast fires once for a new rival action and not on page load
- [ ] Own action result shows in the hero speech bubble
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone): feed panel, toast, bubble

**Test scenarios:**
- Given 30 events for a team, then the feed holds the newest 20.
- Given team A reflects B's curse, then A sees "reflected B's Curse of Burden" and B sees "your Curse of Burden was reflected".
- Given the WS reconnects after missed nudges, then the re-fetched feed contains the missed entries and toasts them once.
- Given a boss placement, then every team's feed shows the announcement.
