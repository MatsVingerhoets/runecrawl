---
title: Put the feed, rewards and standings behind a journal
status: doing
created: 2026-10-03
updated: 2026-10-03
---

HUD track part 3 (owner 2026-10-03). A journal icon in the HUD opens a kit-style scroll (ModalFrame) with tabs: What happened (feed), Your rewards (history), Boss clears (standings) and, until `sys-15` draws them on the board, Hints. Nothing of it stays on the play screen; a rival's action keeps its toast. Blocked by: `hud-01-task-counter`.

Acceptance criteria:
- [ ] Journal button opens the scroll; Escape / backdrop closes it; the board is never covered while closed
- [ ] Tabs show the feed, reward history, standings and hints with the existing wording; empty states per tab
- [ ] An unread marker on the icon when new feed entries arrived since the journal was last opened
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves
