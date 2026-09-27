---
title: Add the team inventory and item actions
status: done
created: 2026-09-26
updated: 2026-09-26
---

Per-team inventory; items used via server-validated actions.

Done with chests-keys-doors: inventory lives in `TeamState.inventory`, shown on the text board (own team only — the view is per team); all actions act on the caller's team, there is no team parameter to forge (test).

Acceptance criteria:
- [x] Inventory shown in the UI; only your own team's inventory is visible
- [x] Use-item endpoint validates ownership and rules (tests)
- [x] Requests acting for another team are rejected (test)
