---
title: Add Steal item (take a random item from a chosen team)
status: todo
created: 2026-09-27
updated: 2026-10-01
---

Using Steal on a chosen team moves one random item from their inventory to yours. Steal is consumed even when the target has nothing (nothing happens then). Counts as sabotage.

Blocked by: team-inventory

Acceptance criteria:
- [ ] Server picks uniformly among the target's items (count-weighted), moves exactly one, consumes the Steal (test)
- [ ] Target with an empty inventory: Steal consumed, no change (test)
- [ ] Cannot target your own team; other teams' inventories are never exposed by the response (test)
- [ ] A Shield on the target team blocks the Steal: Shield and Steal are both consumed, nothing moves (test)
- [ ] Both teams get a WS nudge; Discord post later

2026-10-01 — **Superseded** by `item-07-thiefs-hand` (owner's final item list: Thief's Hand, non-Legendary and unpouched items only; the consumed-even-when-empty rule is kept). Proposal: delete this ticket once the owner agrees (`sys-00-spec-signoff`).
