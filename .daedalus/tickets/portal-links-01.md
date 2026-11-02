---
title: Linked portal pairs, placed so they never shortcut to the boss
status: done
created: 2026-11-01
updated: 2026-11-02
---

Owner 2026-11-01 (on the 1.5× board): the Ancient Portals had little use — travel only went to portals the team had already walked to. Now they come in linked pairs: step on one and travel to its partner, even unexplored. "We need to be smart about the placement." Answers: 2 pairs per labyrinth, two-way, the partner shows as a shadowy preview only while standing on the portal, and travel between any woken portals is dropped.

Placement (my proposal, owner OK on the questions above):
- both ends about the same walk from the entrance (within 2 rooms) and far apart on the map (8+ rooms' walk) — a pair moves a team sideways, never deeper
- the shortest route entrance → boss teleport, counting the links, may get at most 2 rooms shorter; otherwise the pair is re-drawn or dropped
- 4+ rooms from the entrance and from the boss teleport
- the boss teleport among the farthest 10 % of rooms (was 25 %) so the labyrinths' routes are even (Mossy Chambers was 15 rooms)

Acceptance criteria:
- [x] `Room.portalLink` on every Ancient Portal; the validator wants linked, mutual pairs in one labyrinth
- [x] travel only to the partner, no wake needed; old "any woken portal" travel gone (engine + tests)
- [x] generator places 2 pairs per labyrinth by the rules above (`rooms.portalPairs`), tests over 20 seeds incl. the route check
- [x] standing on a portal shows the partner room as a shadowy preview (kind only, dimmed); gone when you step off
- [x] each pair its own colour (owner 2026-11-02, option A): pair 1 the board's colour, pair 2 teal / gold / amber; the shadow preview shows its pair's colour
- [x] board checked on screen (walk preview), owner OK

2026-11-01: built. `Room.portalLink` + validator (mutual pairs); `portalDestinations` = the partner, no wake needed (walking in still wakes the sprite); view `portalGlimpse` = the partner as kind-only intel while standing on the portal (drawn like a scouted room: dark veil). Generator `placePortalPairs` (grid.ts): small backtracking search, ends within PORTAL_DEPTH_SPREAD 2 in depth and PORTAL_GAP 8+ apart, PORTAL_SPACING 6+ from the other pair, PORTAL_FROM_START 4+ from entrance and teleport, route to the teleport at most PORTAL_ROUTE_SAVING 2 shorter (measured: never shorter on 60 labyrinths). `rooms.portalPairs` 2; portals left the special pool, `rooms.specials` [4, 5] to keep the total ≈ 10–12 per labyrinth. TELEPORT_FAR_SHARE 0.25 → 0.1. Seeds 2407 / 3508 / 4609 (`scripts/board-seed-scan.ts` lists what the tests assume): routes 26 / 27 / 22 rooms, 155 Monster Rooms, 2 pairs in each labyrinth. Over 20 seeds ≈ 1 labyrinth in 20 keeps only 1 pair (cramped). Modal text: "linked to another one <direction> of here — its shadow shows on the map". Capture: the shadow shows at full zoom-out; owner to judge the look live.
2026-11-01: owner: "hard to see which portal pairs with which" → dev overlay in the walk preview: `&reveal=1` (or `&links=1` in the fog) draws a line + rings per pair, one colour each (PixiBoard `devLinks`). Checked with links=1 in the fog (headless still stalls on reveal=1).
2026-11-02: owner: "making the portals match in color or design so its clear which is which" → "go for A each pair gets a color". `Room.portalPair` (0, 1 — set by `placePortalPairs`, validator wants both ends equal), view `portalPair` whenever the kind is known (so the glimpse too). Second swirl palettes `ANCIENT_B` in `scripts/portal-kit.mjs ancient-<theme>-b` (ToA teal, CoX gold, ToB amber; stone ring unchanged, clear of the boss teleport's purple) → `portal_ancient_<theme>_b_f00…31`; client `ancientPortalFrames(theme, pair)`. The 96 new frames overflowed the board atlas (shelf packer 4351 px > 4096); a 1024 × 8192 sheet and a separate portal sheet both left the board blank in the capture browser, so `build-atlas.mjs` packs with a skyline packer now: 1790 frames in 4059 px of the 1024 × 4096 sheet (nearly full — the next big art batch needs a plan). `/preview?scene=portal` shows both pair colours under the boss teleport on each board. Boss portal look → own ticket `boss-portal-special`.
2026-11-02: owner on the pair colours: "yea they look great." Done.
