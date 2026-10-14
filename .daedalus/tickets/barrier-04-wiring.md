---
title: Show barriers on locked edges and dissolve them with the rune
status: todo
created: 2026-10-14
updated: 2026-10-14
---

The board draws the matching barrier variant on every known locked corridor and plays the dissolve when the team uses the opener (or completes the Challenge Door's CA). Blocked by: barrier-02-variants, barrier-03-runes.

Acceptance criteria:
- [ ] `Edge.door` (+ challenge doors) → barrier variant per corridor in `mazeLayout` / `PixiBoard` (contents layer); opened edges show nothing
- [ ] dissolve plays once on the live board when the server confirms the opening, for that team only
- [ ] door key labels / key sprites on corridors and the doorway preview scene removed; gate sprites retired to candidates
- [ ] verified on the dev board (screenshot + console clean); lint + tests green
