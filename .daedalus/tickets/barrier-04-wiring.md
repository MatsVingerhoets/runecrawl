---
title: Show barriers on locked edges and dissolve them with the rune
status: done
created: 2026-10-14
updated: 2026-10-15
---

The board draws the matching barrier variant on every known locked corridor and plays the dissolve when the team uses the opener (or completes the Challenge Door's CA). Blocked by: barrier-02-variants, barrier-03-runes.

Acceptance criteria:
- [x] `Edge.door` (+ challenge doors) → barrier variant per corridor in `mazeLayout` / `PixiBoard` (contents layer); opened edges show nothing
- [x] dissolve plays once on the live board when the server confirms the opening, for that team only
- [x] door key labels / key sprites on corridors and the doorway preview scene removed; gate sprites retired to candidates
- [x] verified on the dev board (screenshot + console clean); lint + tests green

Notes (2026-10-15): built and verified (lint, 527 tests, `/preview` capture, console clean). Challenge doors don't exist in the game yet, so only the rune doors are wired. Owner 2026-10-15: "the barriers look perfect" (side lean into the guarded room accepted). The Challenge Door's crimson barrier gets wired in `ca-09`.
