---
title: Show real event facts and the own team's rank
status: todo
created: 2026-10-20
updated: 2026-10-20
---

The event card shows the event name, time left (`events.ends_at`), the number of teams and the own rank. Standing (owner 2026-10-20): rooms cleared across every labyrinth, until a team beats the end boss; from then on, finish order ranks above everyone still playing.

Acceptance criteria:
- [ ] `TeamView` carries the event name, `endsAt` and team count; the card shows "—" when there is no end date
- [ ] One shared `standings()` function ranks teams by the rule above (unit tests: ties, finished teams, voided boss clears)
- [ ] The own rank in the card matches the legend order
- [ ] Typecheck, lint and the full suite pass
