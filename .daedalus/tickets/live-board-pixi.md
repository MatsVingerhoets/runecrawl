---
title: Render the live shared board with PixiJS
status: done
created: 2026-09-26
updated: 2026-09-26
---

Pixel-art dungeon board with a CC0 tileset + wiki item images; every team's token updates live via WS.

Done: `client/src/game/PixiBoard.tsx` + `tiles.ts` (Kenney Tiny Dungeon, CC0, in `client/public/tiles/`), mounted above the text panel. Tile contact sheet: `/tiles/index.html`.

Acceptance criteria:
- [x] Rooms, doors, fog and team tokens render; drag-pan, wheel zoom and two-finger pinch implemented (pinch not yet tried on a real phone)
- [x] Moves by any team appear live without refresh (WS nudge → refetch → redraw)
- [x] Player can choose a direction when their tile is complete (click/tap an adjacent room; locked/blocked rooms ignore taps)
- [x] Verified with daedalus-browse shot + clean console (dev-only `/preview` page renders a fixture view without login)
