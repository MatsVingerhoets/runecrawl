---
title: Tell a returning player what happened while they were away
status: done
created: 2026-11-19
updated: 2026-11-19
---

**Goal:** A player who did not have the board open when a rival's item hit (or was blocked) still learns it the next time they open the board.

**Description:** Owner 2026-11-19, on the Shield block effect: "it is entirely possible that the team with the block does not have the window open, how do we make sure that the user sees this?" Approved plan ("this looks good"): a catch-up on opening the board, through pieces already approved — the hero's speech bubble and the board effect — never a list or panel. Reaching players who never open the page is the Discord bot's job, which the owner wants after everything else.

**Functional requirements:**
- The server remembers per player (not per team) up to when they have seen the feed; each teammate is told once.
- On opening the board the hero tells the missed rival events one bubble at a time, oldest first, each with its board effect (a block's barrier).
- At most 5 events are told; older ones become one closing line ("...and 3 more things happened before that.").
- Only what was aimed at the team is told (item uses). Event-wide news such as a rival's boss clear is left out: owner 2026-11-19, those announcements go through Discord.
- The own team's doings are never told; a player's first look ever has missed nothing.
- Events seen live (toast) count as seen.

**Technical notes:**
- `team_members.feed_seen_at` (migration `0015_feed_seen`); `feedSeenAt` / `markFeedSeen` in `server/src/game/feed.ts`; `GET /api/game` carries `feedSeenAt`, `POST /api/game/feed-seen { at }` moves the mark forward only, never past now.
- `missedEntries`, `catchUpMoreLine`, `CATCH_UP_MAX` in `shared/src/game/feed.ts`; `client/src/game/useCatchUp.ts` (`catchUpSteps`, the timed playback); wired in `client/src/App.tsx`.
- Preview: `/preview?catchup=1` (sample of seven events, replays).

Acceptance criteria:
- [x] Missed rival events are told once per player, oldest first, max 5 plus a count (shared + client tests)
- [x] The mark only moves forward and is capped at now (server test)
- [x] A block replays its barrier with the line (captured in the preview at 1920×950 and 1280×800)
- [ ] Seen by the owner in a real game with two teams (only the preview and tests so far)

**Test scenarios:**
- Given Green curses Blue while Blue is offline and Blue's Shield blocks it, when a Blue member opens the board, then the hero says the line and the barrier plays; on a reload nothing is told again.
- Given another Blue member opens the board later, then they are told too.
- Given eight events were missed, then five are told and the closing line counts three.
