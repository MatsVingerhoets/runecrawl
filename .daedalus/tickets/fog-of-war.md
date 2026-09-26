---
title: Send each team only its visible rooms
status: doing
created: 2026-09-26
updated: 2026-09-26
---

Server builds a per-team view: visited + adjacent rooms. Hidden rooms and chest contents never leave the server.

Blocked by: game-engine-core

Acceptance criteria:
- [ ] View contains only visited + adjacent rooms (test)
- [ ] Unopened chest contents never appear in any API/WS payload (test)
- [ ] Other teams' tokens shown consistently with the visibility rule
