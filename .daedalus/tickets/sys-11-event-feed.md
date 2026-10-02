---
title: Show a per-team event feed and notifications
status: done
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
- [x] `shared/src/game/feed.test.ts` + `server/src/game/feed.test.ts`: target sees "Red used a Curse of Burden on you: your Shield blocked it."; with `revealAttacker` false it is "A rival team …" and `byTeam` is absent; a third team sees nothing
- [x] Feed survives reload: `feedForTeam` runs inside `viewForTeam` (what `GET /api/game` and every action return), read from `item_events` each time (`server/src/game/feed.test.ts`; the phone capture is a fresh load)
- [x] Toast fires once for a new rival action and not on page load (`newRivalEntries` in shared + the seen-set in `App.tsx`; first snapshot only seeds the set)
- [x] Own action result shows in the hero speech bubble (`resultLine`, built with item-07…06; the feed line is the record, the bubble the moment)
- [x] Verified with daedalus-browse: `/art/feed-panel.png` (desktop list under the board), `/art/feed-toast.png` ("Ghouls used a Thief's Hand on you: they took your Smoke Bomb."), `/art/feed-panel-phone.png` (390 px, the rival's line bright, own lines dim); bubbles in the item-05/06/07 captures

**Test scenarios:**
- Given 30 events for a team, then the feed holds the newest 20.
- Given team A reflects B's curse, then A sees "reflected B's Curse of Burden" and B sees "your Curse of Burden was reflected".
- Given the WS reconnects after missed nudges, then the re-fetched feed contains the missed entries and toasts them once.
- Given a boss placement, then every team's feed shows the announcement.

**Notes (2026-10-02, done — first slice):**
- Wording lives in `shared/src/game/feed.ts` (`feedEntry(src, viewer, rules)`): the own team reads "<member> used a <item> on <team>: <effect / blocked by their Shield / their Mirror Charm sent it back — …>", the target "<team | A rival team> used a <item> on you: <they took your X / your Shield blocked it / your Mirror Charm sent it back — …>", third teams nothing (§4). Target-less uses read "Ben used an Oracle Eye." / "Ben sealed a Shield." / "Ben took a Shield out of its pouch.". Member = `users.display_name` (else username), from `item_events.user_id`.
- Server `server/src/game/feed.ts` `feedForTeam(db, ctx)`: newest `rules.feed.size` (new rule, dev default 20, max 200) rows where the team acted or was targeted; attached in `viewForTeam` → `TeamView.feed`. No new index: `item_events` already has single-column indexes on team / target / event, enough at event scale.
- Client: `Feed.tsx` (`<details>` list at the end of the board panel, own lines dim, rivals' bright, "just now / 12m ago" times) + `Toast` (fixed under the top bar, 7 s or tap). The toast only fires for entries that are not `mine`, so the hero's bubble and the toast never double up.
- **Deferred to their own tickets:** reward / boss-clear sources (tables do not exist yet: `reward-*`, boss placement), board-wide announcements (nothing announces yet), move entries with the acting member (needs a `team_actions` log — add it when `sys-10` / the scoreboard needs moves anyway). Discord later.
- Deleting a team cascades its `item_events` rows (as target too), so the dev feed lost today's test uses on the temporary rivals — expected.
