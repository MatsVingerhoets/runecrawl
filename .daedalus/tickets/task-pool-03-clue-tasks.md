---
title: Bring the clue tasks into the game
status: done
created: 2026-11-02
updated: 2026-11-02
---

The six approved clue tasks (clueb#1, cluee#1, cluem#1, cluem#2, clueh#1, cluel#c1) were left out of `TASK_POOL`: their logs were simulated as numbered groups ("Easy unique 12"), not real item names.

Acceptance criteria:
- [x] each tier's collection-log items fetched from the OSRS Wiki (`scripts/clue-logs-fetch.mjs` → `scripts/clue-logs.json`: 16 / 131 / 115 / 134 + 24 rare / 59 + 39 rare); the sim keeps its groups (slot counts match the wiki), so the approved hours stand — the export swaps in the real names
- [x] clue caskets count once: Dink's loot notifier already reports them ("Include Clue Loot", on by default), so the CLUE notification stays ignored — counting it too would double every casket (route test; Setup menu text says to keep Include Clue Loot on)
- [x] the clue tasks are back in the export (161 Monster Room, 11 crypt tasks; 5 clue rooms on the board); the "no placeholder names" check passes; card lines read "Different log items" / "Any log item" (https://runecrawl-dev.matsv.me/art/clue-cards.png)
