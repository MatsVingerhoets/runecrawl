---
title: Boss teleport 1: teleport rule in the engine (test-first)
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Blocked by: boss-teleport-00-spec. Pure rules in `shared/src/game/`: a teleport room kind, a teleport action that moves the team to the labyrinth's boss room, the return teleport, and the soft-lock validator taught about teleports. Server action + route, fog view: the boss room's link is never sent before the teleport is found.

Acceptance criteria:
- [ ] Engine tests first: teleport moves to the boss room, return teleport, blocked while the current task is unfinished (if the spec says so)
- [ ] `POST /api/game/teleport` validated server-side; WS nudge; route tests
- [ ] Soft-lock validator accepts boards whose boss is only reachable by teleport and rejects boards without a reachable teleport
