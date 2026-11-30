---
title: Review screenshot claims from the admin page, also on a phone
status: done
created: 2026-11-28
updated: 2026-11-30
---

Admin side of `manual-upload-approval`. The owner reviews claims on his PHONE too, so this page is the one exception to "desktop only". Accepting counts the claim exactly like a Dink drop / kill / CA; rejecting just drops it — the owner tells the team himself by DM, the game shows no reason. Blocked by: manual-upload-approval.

Acceptance criteria:
- [x] Pending-claims list on the admin page: the image (tap to enlarge), team, player, what is claimed, the day's password next to it, when it was sent
- [x] Accept → counts through the same progress path as Dink (room task / kill units / `ca_completions` source `manual`); reject → status `rejected`, nothing counts; both logged in `admin_log`; two admins at once cannot both win
- [x] Images served to admins only
- [x] A count of pending claims on the Admin link
- [x] Works on a phone (≈ 390 px wide, touch) as well as 1280 / 1920 — captured at all three

**Progress:**
- 2026-11-28 — Built, waiting for the owner's look. Page `/admin/claims` (phone first; dev preview `/admin/claims?preview`, `&empty`): one card per claim — screenshot (tap = full screen with the day's password under it, "Open full size" for pinch zoom), what is claimed, the password of the player's day in big letters, team, player (RSN), room, time; big Accept / Reject (reject asks first). Count on the play screen's Admin menu (badge + "Screenshots (N waiting)") and a link at the top of `/admin`; both refetch on every live update. Server `server/src/admin/claims.ts` + routes `GET /api/admin/claims`, `GET /api/admin/claims/:id/image` (admins only, path kept inside the data dir), `POST …/accept`, `POST …/reject`, both in `admin_log` as `claim.accept` / `claim.reject`. Accept goes through `recordLoot` (item, `kill:<boss>`) or `recordCaCompletion` (CA, judged at the claim's time) with the claim re-checked and row-locked under the team lock: the claim row itself becomes the counted drop (`ignored` when nothing wants it any more — the admin is told). A counted CA claim row is undone from the CA list, not as a drop. Tests `server/src/admin/claims.test.ts` (list, image admin-only, accept counts, reject counts nothing, accept vs reject at once = one wins, CA → `ca_completions` source `manual`). 885 green. Captured at 390 (touch), 1280, 1920.
- 2026-11-30 — Owner answered both edge cases (DECISIONS): a waiting claim of the Hall trial's CA holds the trial open (`HallRun.held`, `holdHall` on submit under the team lock, `releaseHall` on accept / reject; `expireHall` and the sweep skip held trials; the Hall text says "Your screenshot of … waits for an admin"); accepted, the trial pays when the claim was sent inside the time, even after walking out. A CA-bonus claim pays the room it was sent from even after clearing / moving on (`caBonusOn` / `hallOn` `claim: { room }`), and a later Blood Contract does not freeze it. Reject now runs under the team lock too. Shared tests added; 887 green.
- 2026-11-30 — Owner approved the review page ("looks good!"). Done. New-claim alerts come with the Discord bot (ticket `discord-bot`).
