---
title: Review screenshot claims from the admin page, also on a phone
status: todo
created: 2026-11-28
updated: 2026-11-28
---

Admin side of `manual-upload-approval`. The owner reviews claims on his PHONE too, so this page is the one exception to "desktop only". Accepting counts the claim exactly like a Dink drop / kill / CA; rejecting just drops it — the owner tells the team himself by DM, the game shows no reason. Blocked by: manual-upload-approval.

Acceptance criteria:
- [ ] Pending-claims list on the admin page: the image (tap to enlarge), team, player, what is claimed, the day's password next to it, when it was sent
- [ ] Accept → counts through the same progress path as Dink (room task / kill units / `ca_completions` source `manual`); reject → status `rejected`, nothing counts; both logged in `admin_log`; two admins at once cannot both win
- [ ] Images served to admins only
- [ ] A count of pending claims on the Admin link
- [ ] Works on a phone (≈ 390 px wide, touch) as well as 1280 / 1920 — captured at all three
