---
title: Send each team only its visible rooms
status: done
created: 2026-09-26
updated: 2026-09-26
---

Server builds a per-team view: visited + adjacent rooms. Hidden rooms and chest contents never leave the server.

Done: `buildTeamView` in `shared/src/game/view.ts`; `team_state.state` jsonb + `chest_openings`; `GET /api/game`, `POST /api/game/move`; WS `update` nudges; text board in the client until Pixi. Dev: `npm run seed:dev -w server` creates a running event + a team per user.

Acceptance criteria:
- [x] View contains only visited + adjacent rooms (shared `view.test.ts` + API test)
- [x] Unopened chest contents never appear in any API/WS payload (WS only sends nudges; API tested)
- [x] Other teams' tokens: position + progress always public (shared board), room details stay fogged per team
