---
title: Portal 2: test the portal in three dungeon styles
status: done
created: 2026-09-30
updated: 2026-09-30
---

Blocked by: portal-01-base-concept. `/preview?scene=portal`: the approved portal in the ToA kit room and in two test rooms toned to the CoX and ToB themes (stand-ins), each with a token and a label, at 1× and 2×.

Acceptance criteria:
- [x] Scene exists (dev only), all three rooms side by side
- [x] Brief criteria 3–9 checked per room: readable, palette-compatible, clear animation, theme-neutral, same game, distinct from props/floor, not overpowering (table in `art/PORTAL.md`)
- [x] Fixes (if any) applied to the one portal, not per theme; owner approves

2026-09-30 — `/preview?scene=portal` now draws three labyrinths (`labyrinthsShown` prop, dev only); CoX / ToB rooms are the ToA kit under a stand-in tint (`KIT_TINT`). Captures `/art/portal-02-toa|cox|tob|overview.png`. No per-theme fixes needed. Awaiting the owner.

2026-09-30 — owner approved the three-dungeon test ("this looks great") and asked for a float: the portal now bobs 0–6 px over a floor shadow that shows the movement (spec updated); captures refreshed in all three rooms.
