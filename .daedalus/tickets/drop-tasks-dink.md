---
title: Detect drops via the Dink webhook
status: done
created: 2026-09-26
updated: 2026-09-26
---

Dink webhook endpoint; drops matched by RSN to the player's team and its current tile task; counts immediately.

Done: `server/src/dink/` (parse, service, routes), `POST /api/dink/:token`, `users.dink_token`, drops rows recorded, WS nudge; the player's personal webhook URL is shown under "Dink setup" on the landing page.

Acceptance criteria:
- [x] Tile task = required item(s) + count; progress tracked per team
- [x] Dink LOOT payload parsed (fixture test, JSON + multipart with screenshot); webhook URL carries a per-player secret token AND the payload RSN must match the player's RSN
- [x] Drops before event start / after end ignored
- [x] Completing a tile unlocks movement; update pushed over WS
