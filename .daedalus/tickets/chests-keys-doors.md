---
title: Add dead-end chests, keys and locked doors
status: doing
created: 2026-09-26
updated: 2026-09-26
---

Chests on dead ends give items (key, shield, dash, ...); keys open matching doors.

Blocked by: game-engine-core

Acceptance criteria:
- [ ] Opening a chest adds its hidden contents to the team inventory (race rule: first team empties it)
- [ ] Using a key opens the matching door for that team
- [ ] Soft-lock validator accounts for key reachability
