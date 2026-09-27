---
title: Detect drops via the Dink webhook
status: doing
created: 2026-09-26
updated: 2026-09-26
---

Dink webhook endpoint; drops matched by RSN to the player's team and its current tile task; counts immediately.

Blocked by: game-engine-core, database-schema-migrations

Acceptance criteria:
- [ ] Tile task = required item(s) + count; progress tracked per team
- [ ] Dink LOOT payload parsed (fixture test); webhook protected by a secret token
- [ ] Drops before event start / after end ignored
- [ ] Completing a tile unlocks movement; update pushed over WS
