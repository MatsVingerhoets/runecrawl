---
title: Boss teleport 1: teleport rule in the engine (test-first)
status: done
created: 2026-09-29
updated: 2026-09-30
---

Blocked by: boss-teleport-00-spec. Pure rules in `shared/src/game/`: a teleport room kind, a teleport action that moves the team to the labyrinth's boss room, the return teleport, and the soft-lock validator taught about teleports. Server action + route, fog view: the boss room's link is never sent before the teleport is found.

Acceptance criteria:
- [x] Engine tests first: teleport moves to the boss room, return teleport, blocked while the current task is unfinished (if the spec says so)
- [x] `POST /api/game/teleport` validated server-side; WS nudge; route tests
- [x] Soft-lock validator accepts boards whose boss is only reachable by teleport and rejects boards without a reachable teleport

Done 2026-09-30 (owner rules: no way back, prompt on entry): `RoomKind 'teleport'` (no task), `Edge.teleport` (always one-way, never walked: `move()` → `use-teleport`), `teleport()` in the engine, `MoveOption.teleport`; validator: a teleport room has exactly one teleport, to its own boss, and no task; view: a teleport never reveals the boss room (blacked out until visited), `RoomView.portal` on teleport rooms, `EdgeView.teleport` once both ends are known. `POST /api/game/teleport` + WS broadcast + route test. Client: `BossPrompts.tsx` — arriving in the teleport room asks "Teleport to the boss / Not now" (no way back), beating a boss asks "Go through the door / Not yet"; the text board keeps a button to reopen either; clicking the boss room from the teleport room opens the prompt. Captures `/art/boss-teleport-prompt.png`, `/art/boss-teleported.png`, `/art/boss-door-prompt.png`. (The return-teleport criterion is void: owner, no way back.)
