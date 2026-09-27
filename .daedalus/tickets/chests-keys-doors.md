---
title: Add dead-end chests, keys and locked doors
status: done
created: 2026-09-26
updated: 2026-09-26
---

Chests on dead ends give items (key, shield, dash, ...); keys open matching doors.

Done: `POST /api/game/open-chest` (race via `chest_openings` unique row), `POST /api/game/use-key`; text board shows the chest, inventory and a "Use key" button on locked moves.

Acceptance criteria:
- [x] Opening a chest adds its hidden contents to the team inventory (race rule: first team empties it)
- [x] Using a key opens the matching door for that team
- [x] Soft-lock validator accounts for key reachability (stricter: keys are never required — locked doors are shortcuts only, see DECISIONS)
