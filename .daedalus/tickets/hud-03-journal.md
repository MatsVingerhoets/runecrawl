---
title: Put the feed, rewards and standings behind a journal
status: doing
created: 2026-10-03
updated: 2026-10-03
---

HUD track part 3 (owner 2026-10-03). A journal icon in the HUD opens a kit-style scroll (ModalFrame) with tabs: What happened (feed), Your rewards (history), Boss clears (standings) and, until `sys-15` draws them on the board, Hints. Nothing of it stays on the play screen; a rival's action keeps its toast. Blocked by: `hud-01-task-counter`.

Acceptance criteria:
- [x] Journal button opens the scroll; Escape / backdrop closes it; the board is never covered while closed
- [x] Tabs show the feed, reward history, standings and hints with the existing wording; empty states per tab
- [x] An unread marker on the icon when new feed entries arrived since the journal was last opened (per team, localStorage)
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves

**Built 2026-10-03 (awaiting the owner's OK):** `client/src/game/journal.ts` (`JOURNAL_TABS`, `unreadCount`, `journalSeen` / `markJournalSeen`), `Journal.tsx` (`JournalButton` = pixel book drawn in CSS box-shadows inside a hotbar slot, gold count; `JournalModal` on the kit frame with four tab buttons, a scrolling page, Close), `useRewardHistory` hook shared with the panel's list. Wired in `App.tsx` next to the HUD side markers. Captures `/art/hud-journal-button.png`, `/art/hud-journal.png`, `-rewards`, `-hints`, `-phone`. The panel's own feed / rewards / standings / hints lines stay until `hud-04`.
