---
title: Rewrite item texts for the modal
status: todo
created: 2026-10-01
updated: 2026-10-01
---

The modal shows the registry text as-is, so every item gets 1–3 short sentences (effect, consequence, restriction — e.g. Cloak: "Skip the current room. The room counts as passed, but gives no reward. Cannot be used in boss rooms."), plus an optional `warning` (hostile / one-way) and the "why not" reasons used when Use item is disabled. Lives in `shared/src/game/items.ts`; no text inside the modal code.

Acceptance criteria:
- [ ] All 30 descriptions rewritten in short sentences, checked against the item tickets' rules
- [ ] `warning` for hostile and one-way items; reasons for every disabled case
- [ ] Owner reads and approves the full list (one table in this ticket)
- [ ] `items.test.ts` checks every item has a description of at most 3 sentences
