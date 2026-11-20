---
title: Add a scrollable item log to the play screen
status: done
created: 2026-11-20
updated: 2026-11-20
---

Owner 2026-11-20: "i want a chat widget where all items that are gotten, or items used against us or by us. like a log that is scrollable." A chat-style panel under the team list (left column), fed by the existing team feed (`view.feed`, kinds `item` + `reward`; boss clears stay out — event-wide news goes to Discord). This is the owner's own ask, so it overrides the older "no text lists on the play screen" rule for this one panel.

Acceptance criteria:
- [x] Shows items the team got, items the team used and items used on the team, oldest at the top, newest at the bottom
- [x] Scrolls inside its own panel; stays at the newest line unless the player scrolled up
- [x] Each line tells its kind at a glance (got / ours / against us) and carries the item's icon and age
- [x] Unit test on the line rules; full suite green
- [x] Captured at 1280 and 1920×950; owner's verdict recorded here

**Progress:**
- 2026-11-20 — Built and captured at 1280 and 1920×950 with sample lines (`/preview?scene=layout`); full suite 861 green. Waiting for the owner's verdict; not yet seen with a real game feed.
- 2026-11-20 — Owner: "reduce the chat font size" (done: 16 px) and "lets add tabs, for drops, items and what else?" → tabs **All / Items / Drops / Event** built: Drops = the team's counted OSRS drops (`view.logDrops`, new server query, no kill units), Event = boss clears. Full suite 863 green. Waiting for his verdict on the tab set.
- 2026-11-20 — Tab buttons restyled as quiet words with a brass underline (owner: buttons "too big and on the nose"). **Owner's verdict: "thats pretty clean".** Checked at 1280 and 1920×950 with sample lines; full suite 863 green. Closed. Not yet seen with a real game's feed — reopen if a real event shows a problem.
