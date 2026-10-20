---
title: Show the event's start, end and countdown
status: done
created: 2026-10-20
updated: 2026-10-20
---

The event card shows the event name, its start and end, and a live countdown. Owner 2026-10-20: the team count and the own rank left the card ("a bit useless when you can see all of them on the left"); the standing order lives in the legend (`layout-03`).

Acceptance criteria:
- [x] `/api/game` sends `event.startsAt` next to `endsAt`; the card shows "Sat 24 Oct, 18:00" style dates, "—" when unset
- [x] Countdown in days, hours, minutes and seconds, ticking every second, to the end (to the start, labelled "Starts in", before the event begins; "ended" after)
- [x] `countdown()` unit tests; typecheck, lint and 684 tests pass
- [x] Checked in the mockup at 1280 (`/preview?scene=layout`); the dev event has no dates yet (set them under Dungeon master)
