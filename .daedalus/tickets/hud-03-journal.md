---
title: Put the feed, rewards and standings behind a journal
status: todo
created: 2026-10-03
updated: 2026-10-03
---

HUD track part 3 (owner 2026-10-03). A journal icon in the HUD opens a kit-style scroll (ModalFrame) with tabs: What happened (feed), Your rewards (history), Boss clears (standings) and, until `sys-15` draws them on the board, Hints. Nothing of it stays on the play screen; a rival's action keeps its toast. Blocked by: `hud-01-task-counter`.

Acceptance criteria:
- [ ] Journal button opens the scroll; Escape / backdrop closes it; the board is never covered while closed
- [ ] Tabs show the feed, reward history, standings and hints with the existing wording; empty states per tab
- [ ] An unread marker on the icon when new feed entries arrived since the journal was last opened
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves

**Dropped 2026-10-03 (owner):** a journal modal was built (book button in the hotbar row, kit frame with four tabs) and the owner rejected it — "it does not fit the UI and looks ugly"; the code was reverted (commit 7b8b5f6 → revert). Not to be rebuilt unless the owner asks; if it comes back, no tab bar and no text-heavy page — think a single small scroll, or the information in the board itself. `hud-04` must settle where the feed / rewards / hints go without it.
