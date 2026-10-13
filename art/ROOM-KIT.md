# Room kit — visual specification (Epic: Modular Egyptian Maze Room System)

> Ticket 0. Binding for every asset and renderer change in the epic. Read it before generating
> anything; every later ticket refers back here. Owner's global rules are at the bottom.

## Projection

- **Strict flat 2D orthographic**, straight down onto a map cell. No perspective, no vanishing
  point, no receding floor, no isometric angle, no camera "looking into" a room.
- The **top wall is a flat decorative band** along the top edge of the cell (a map boundary with
  Egyptian decoration), not a wall face receding into depth. Side and bottom walls are plain
  narrow bands of the same masonry.
- Lighting is even across the whole asset. No cast shadows across the floor, no vignette, no glow.
- **Wall meets floor on a solid 2 px base line** (the strip's last authored row is `#2c1f10`), so the
  wall reads as architecture and the floor as its own plane. The floor is calm and low-contrast
  (encounters, text and overlays go on top of it); the walls carry the detail.
  Fog of war does the dimming in the renderer (unknown ×0.34, known ×0.55, visited ×1).

## Grid and dimensions

All assets are **authored at half size** and shown ×2 (nearest neighbour), like the rest of the
atlas (`scale: 2` in `art/manifest.json`). Sizes below are **screen px (authored px)**.

| piece | size | where in the cell |
|---|---|---|
| cell (one maze room) | 160 × 160 (80 × 80) | 7 × 7 cells, 48 px gap between cells for corridors (grid pitch 208) |
| wall_top | 128 × 24 (64 × 12) | x 16–144, y 0–24 |
| wall_bottom | 128 × 16 (64 × 8) | x 16–144, y 144–160 |
| wall_left / wall_right | 16 × 120 (8 × 60) | y 24–144, x 0–16 / 144–160 |
| corner_tl / corner_tr | 16 × 24 (8 × 12) | the top wall's end blocks |
| corner_bl / corner_br | 16 × 16 (8 × 8) | the bottom wall's end blocks |
| floor (playable area) | 128 × 120 (64 × 60) | x 16–144, y 24–144 |
| floor_base_NN | 128 × 128 (64 × 64), seamless | drawn at (16, 24); the bottom wall covers its last 8 rows |
| door_top | 48 × 24 (24 × 12) | replaces the middle of wall_top, x 56–104 |
| door_bottom | 48 × 16 (24 × 8) | replaces the middle of wall_bottom, x 56–104 |
| door_left / door_right | 16 × 48 (8 × 24) | replaces the middle of the side wall, y 60–108 |
| overlays | ≤ 48 × 44 (24 × 22), transparent, 77 pieces (8 big) | edges and corners only, never the centre; five zones (topWall, sideWall, bottomEdge, floor, corner), 0–1 piece per zone; the room's wear level (clean 15% / slightly worn 45% / more weathered 40%) sets how many zones (0 / 2–3 / 4–5); only weathered rooms may take one big piece; the first piece is always a solid mark, never a translucent tint |

- **Wall thickness:** 24 px top (room for the carved band; was 32, owner: too heavy), 16 px on the other three sides.
  Two adjacent cells therefore share a 32 px thick wall (16 + 16), and a doorway through it is a
  48 px wide, 32 px long passage.
- **Doorway:** 48 px wide, centred on its wall. Door pieces are opaque and drawn OVER the wall
  strip, so a wall strip is never sliced; a side is "open" simply by adding the door sprite.
  A door piece is the room floor continuing through the wall between two 2 px joint lines
  (jambs), so the clear passage is 44 px; it needs no generation (built from the floor, 2026-09-28).
  Since 2026-10-13 the west side is a BUILT doorway (§Doorways: `doorway_left_01` frames the same strip with jambs
  and a threshold); the other three sides keep the plain strip until the owner has judged it.
- **Centre stays clear:** the middle 60 % of the floor (x 41–119, y 48–120 of the cell) never
  gets an overlay. Labels sit on the bottom rows of the floor, tokens stand above them.

## Palette

Warm sandstone / dusty brown, dungeon-dim but not black (fog darkens further). Direction:

| role | hex | note |
|---|---|---|
| floor shadow / joints | `#362615` | darkest floor tone |
| floor mid | `#553e23` – `#6b512e` | most of the floor |
| floor light | `#755c3a` | worn highlights, sparse |
| wall block mid | `#6e5433` | a step lighter than the floor so the band reads |
| wall block light | `#8a6a3e` | block tops / edges |
| carving / mortar dark | `#2c1f10` | hieroglyph lines, joints |
| accent (carvings only) | `#5b7d8a` (faded teal) or `#a53f2a` (faded red) | tiny amounts, walls only |

The **approved floor defines the real palette**. `floor_base_01` (2026-09-28, darkened ×0.7 on the owner's
"a bit darker, it's a dungeon") uses exactly `#755c3a #6b512e #604828 #553e23 #453118 #362615`
(mean luminance 84; contrast then pulled to 65 % around the mean on the owner's "a bit busy", so the working floor colours are `#715836 #6a512f #634b2b #5c4527 #523c20 #48351e`) — walls may add the darker `#2c1f10` and one lighter edge tone around `#8a6a3e`. Every later asset is generated with that list as `input_palette` (or with the
approved asset as a reference image) so nothing drifts. No pure black, no pure white, no
saturated colours outside the accent row.

## Naming

`<kind>_<part>_<NN>.png`, two-digit index, lower-case, underscores. Files in `art/gen/`, one
entry each in `art/manifest.json` with `scale: 2` and `optional: true`; the atlas frame has the
same name. Kinds and parts:

- `floor_base_01`, `floor_base_02`, …
- `wall_top_01`, `wall_left_01`, `wall_right_01`, `wall_bottom_01`
- `corner_tl_01`, `corner_tr_01`, `corner_bl_01`, `corner_br_01`
- `door_top_01`, `door_bottom_01`, `door_left_01`, `door_right_01` (the passage strips); `doorway_left_01` / `doorway_right_01` (the side doorway modules, §Doorways); `gate_closed_01` / `gate_open_01` (the leaves, §Gates, candidates)
- `corridor_horizontal_01`, `corridor_vertical_01`, `corridor_transition_left/right/top/bottom_01`
- `overlay_corridor_crack_01`, `overlay_corridor_rubble_01`, `overlay_corridor_sand_01`
- wear: `overlay_hiero_fade/gap_NN`, `overlay_ledge_crack/block/chip_NN` (topWall); `overlay_wall_crack/corner/chip/streak/discolour/notch_NN` (sideWall); `overlay_bottom_chip/crack/block_NN` (bottomEdge); `overlay_floor_crack/wear/scuff/stain/sand_NN` (floor); `overlay_sand_edge_NN`, `overlay_corner_dust_<corner>`, `overlay_corner_rubble_NN`, `overlay_fragment_NN` (corner); big: `*_long_NN`, `*_wide_NN`, `*_big_NN`, `overlay_collapse_NN` — the set is defined in `scripts/wear-overlays.mjs`
- Rejected takes go to `art/gen/candidates/` with a descriptive name; prompts, seeds and costs
  are logged in `art/PROMPTS.md` (batch 7).

## Corridors (owner, 2026-09-28: rooms no longer touch)

Adjacent rooms are separated by a **gap of 48 px (24 authored)** — 30 % of the room width — so
the 7 × 7 grid pitch is **208 px** (160 + 48) on both axes. Two rooms that are connected in the
maze get a **straight corridor** in that gap; unconnected neighbours keep the empty gap (plate
background). Corridors are horizontal or vertical only; no bends or junctions (a corridor is a
connector between exactly two doorways, never an extra room). Same palette, same projection,
same lock via `input_palette`.

| piece | size | where |
|---|---|---|
| corridor_horizontal_NN | 48 × 80 (24 × 40) | the gap between two rooms in a row; y = room y + 44, so its 44 px floor (y 18–62 of the piece) lines up with the doorway's clear passage (room y 62–106) |
| corridor_vertical_NN | 80 × 48 (40 × 24) | the gap between two rooms in a column; x = room x + 40 |
| corridor_transition_left / right_NN | 16 × 80 (8 × 40) | drawn over the left / right end of a horizontal corridor where its two wall bands butt into the room wall beside the doorway (jambs, threshold) |
| corridor_transition_top / bottom_NN | 80 × 16 (40 × 8) | the same for the top / bottom end of a vertical corridor |
| overlay_corridor_<what>_NN | ≤ 24 × 24 (12 × 12), transparent | on a corridor wall band or the floor edge; never on the centre line (the middle 22 px of the 44 px floor) |

- Corridor walls are 18 px bands on both sides (the corridor is too short for a decorative top
  band); the floor is 44 px across, the same tile family as the room floor, matching the door
  pieces' clear passage (their joint lines continue as the corridor walls' inner edge).
- A connected side is drawn as **room door piece → transition → corridor base → transition →
  door piece**; the door pieces of ticket 7 stay exactly as specified, the corridor never
  replaces them.
- Wear: 0–1 overlay per corridor, half of the corridors bare, reusing the small room pieces that
  fit the wall bands (≤ 14 px across) or the floor edge strip (≤ 11 px across), between the end
  blocks, never on the centre line. No props, puddles or centre objects. A corridor must always
  read as passable.
- Fog: a corridor is drawn only for an edge the client knows (`view.edges`); its dim is the
  brighter of its two rooms' states (visited + visited = full, visited + known = known).
  Door-key labels and one-way arrows sit on the corridor, not on the room edge.
- Layering per corridor: base → overlay → transitions → key text / arrow.

## Doorways (doorway-west-01, round 4 — owner 2026-10-13: "side doorway housings and barred door leaves … one coherent system … west CLOSED, east OPEN")

A side doorway is a **dedicated module**, not a hole: the plain floor strip through the wall (`door_left_01` /
`door_right_01`) stays the opening, and ONE compact piece per side frames it from the board's own wall stone, **inside
the wall strip's own footprint** — the corridor's end block, the wall courses beyond and the floor are untouched. East
and west are the same drawing mirrored (`doorway_left_01` / `doorway_right_01`, 16 × 96 at room **(0, 36)** /
**(144, 36)**, `DOORWAY_WEST` / `DOORWAY_EAST`, `scripts/board-hd-doorway.mjs`). The gate is part of the same system: two
barred leaves that slide along the wall — out of the housings into the opening (closed), back into the housings (open).
No swinging leaf, nothing in the room. Rejected on the way (owner, same day, in `art/gen/candidates/`): round 1
`doorway_left_v1_box` (36 × 80 across the shared wall: "a box attached to the wall"), round 2 `_v2_flush` / `_v2_recess`
(16 × 64: "a thin strip / wall-edge tweak"), round 3 `_v3_jambs` (16 × 80, solid jamb stones — superseded by the
housings once the RD concept showed where the leaves go). North / south keep their plain strips until the side pair is
approved.

| part | where (room px, west; east mirrored) | what |
|---|---|---|
| upper / lower housing | x 0–16, y 36–60 and 108–132 | a stone frame 16 × 24 (1-px mortar joint to the course beyond and to the corridor block, lit far row + corridor-side column `966b49`, shaded room-side column `634630`, the wall's base line on the room side) around a **pocket** 12 × 22 open towards the opening — the opening's floor texture continued into the slot, shaded (0.60–0.76) so it reads as a recess, not a pit; lit side wall on the corridor side |
| grooves | y 60–62 and 106–108 | 2 px dark (`3d2c1e` + `2c2016`) across the wall between each housing and the opening — the leaves' track |
| opening | x 0–13, y 62–106 | the 44-px floor strip one step DOWN in its own tones; a 2-px shadow under the upper groove; a 1-px shaded lip on the corridor side |
| sill | x 13–16, y 62–106 | 3 px at the room face: lit edge `77553a`, flat `6d4e35`, shaded `593f2b` |

Rules: the clear opening stays 44 px (gameplay, corridor strip and hero path untouched). Wear keeps off the door pieces a
room really has (`wearKeepOut(doors)`): beside a side doorway the wall column has no room for a chip, so side-wall wear
only sits on doorless sides, and a zone that cannot place a piece is skipped for the next in the room's order. Camera:
the initial world position is rounded to whole pixels (`PixiBoard`) — on a half pixel `roundPixels` split neighbouring
sprites.

Captures: `/art/doorway-system-01.png` (zoom 1: west closed, east open in the middle room; empty housings in the
others), `/art/doorway-system-01-zoom4.png` (4×); earlier rounds `/art/doorway-west-01-v3.png` + `-v3-zoom3.png`
(round 3), `-variants.png` + `-variants-zoom3.png` (round 2), `-compare.png` + `-zoom3.png` (round 1).

## Gates (candidate, round 4 — same ticket)

`gate_closed_01` / `gate_open_01` (12 × 96, `scripts/board-hd-doorway.mjs`) are transparent overlays on the doorway's
middle column (room (2, 36) / (146, 36), `GATE_RECT`), drawn above the doorway piece: two barred iron leaves 12 × 22
(1-px frame, three vertical bars — lit `5c5c66` + dark `26262c` columns with transparent gaps — and a 3-px rail
`5c5c66` / `3a3a42` / `26262c` on the meeting edge; outline `141416`). **Closed:** the leaves meet in the middle of the
opening (rails at y 81–87), the pockets empty. **Open:** each leaf parked in its housing's pocket (rails at the groove
mouths), the 44-px opening clear. Frontal convention (a true top-down gate across a side passage would be a 2-px
line). Dev preview only: `RoomSpec.gates` (`GATE_PREVIEW`, `/preview?scene=doorway&gates=1` puts closed on the middle
room's west and open on its east); no gameplay wiring until the owner approves the system.

## Boss room (boss-teleport 3, owner 2026-09-29)

A standalone room of **2 × 2 cells**: 368 × 368 (two cells plus the 48 px gap between them, so it lines up with the grid
pitch), built from the **same parts** as every room — no new art, no inner walls, no doors (it is not joined to the maze;
the teleport is the way in). Each long run walks its seamless part from the right source offset (`tileRun()`), so nothing
is stretched and there are no seams:

| run | part | pieces |
|---|---|---|
| top band, x 16–352 | `wall_top_01` (128) | 128 + 128 + 80 |
| bottom strip, x 16–352 | `wall_bottom_01` (128) | 128 + 128 + 80 |
| side strips, y 24–352 | `wall_left_01` / `wall_right_01` (120) | 120 + 120 + 88 |
| floor, x 16–352 × y 24–360 | one `floor_base_NN` (128², seamless) | 3 × 3 crops; the last rows run under the bottom strip, like a cell |
| corners | `corner_*_01` | at the four corners |

Placed 96 px right of the grid, centred on it (`bossRoomParts()` in `roomKit.ts`, `bossRoom()` in `PixiBoard.tsx`).

## Layering (renderer z-order per cell, bottom to top)

1. floor variant (`floor_base_NN`)
2. floor overlays
3. walls: top, left, right, bottom
4. corners
5. door pieces (opaque, over their wall)
6. wall / corner overlays
7. special-room content through the CONTENT SLOT (32 × 32 in the clear centre, `CONTENT_SLOT`): start stairs, closed / opened chest; encounter art later through the same slot; boss = the alcove, keys = edge markers — never baked into the base parts — the sprites that go in here follow `art/CONTENT-KIT.md` (content kit: same density, palette envelope, dark-brown outlines, checked with `scripts/content-check.mjs`)
8. ~~label~~ — removed (owner, 2026-09-30): rooms carry no text on the board; the task shows in the panel under it

Board layers above the cells (`PixiBoard.tsx` `draw()`, one container each, bottom to top; fog-of-war ticket 5):

| # | layer | holds |
|---|---|---|
| 1 | `plates` | plate frame + title band ground |
| 2 | `rooms` | cells (layers 1–6 above), corridors + corridor wear, boss corridor / alcove ground |
| 3 | `contents` | room content (layer 7), door key labels + key sprites, one-way markers |
| 4 | `leaving` | rooms that just dropped out of the adjacent ring, fading out while the mist closes over them |
| 5 | `veil` | one piece per veiled room: ADJACENT at `FOG.veilOpacity`, REVEALED darker at `FOG.revealedOpacity`; tweened when a room changes state |
| 6 | `fog` | the mist mass over HIDDEN cells (`fogMist.ts`, one canvas per labyrinth) |
| 7 | `frames` | current-room / locked-move frames |
| 8 | `tokens` | team tokens + name plates (only in rooms that are drawn, so never inside the mist) |
| 9 | `chrome` | plate titles, START HERE, win chest — UI, above the mist |

Rooms are drawn at full brightness (`dim` 1): every bit of darkening comes from layers 5 and 6, never a tint on
the room sprites; HIDDEN cells are not drawn at all.

## Assembly rule

A room is **assembled from parts, never a painted whole**: floor + 4 walls + 4 corners + door
pieces per open side + 0–3 overlays. Retro Diffusion is asked for one part at a time; each
part is judged on the board before the next one is generated.

## Asset usage (room-kit ticket 13 / content-kit ticket 12, 2026-09-29)

Every atlas frame and the code that draws it. `npm run art:build` packs `art/manifest.json` →
`client/public/tiles/runecrawl-32.{png,json}` and writes the content gallery; nothing else ships.

| category | frames | drawn by |
|---|---|---|
| floors | `floor_base_01…03` (128 × 128, ×2) | `roomParts()` → `floorVariantFor()` picks one per room from the room hash; `roomCell()` in `PixiBoard.tsx` |
| wall strips | `wall_top_01`, `wall_left_01`, `wall_right_01`, `wall_bottom_01` | `roomParts()`, one per side, over the floor |
| corners | `corner_tl/tr/bl/br_01` | `roomParts()`, the strips' end blocks |
| door pieces | `door_top/bottom/right_01`, `doorway_left_01` (west: the doorway module, `DOORWAY_WEST`, inside the wall strip) | `roomParts(spec)` adds one per open side, over its wall strip; `door_left_01` stays the source strip of the doorway piece |
| corridors | `corridor_horizontal_01`, `corridor_vertical_01`, `corridor_transition_*_01` | `corridorParts(dir)`; `mazeLayout()` lists a corridor per known edge; drawn dimmed by the brighter end |
| wear overlays | `overlay_*` (77, registry `client/src/game/wearOverlays.json` from `scripts/wear-overlays.mjs`) | `overlayParts(key)` per room by wear level and zone; `corridorOverlayParts()` on corridors |
| room content | `content_entrance_01`, `content_chest_01`, `content_chest_open_01`, `content_key_01` | `resolveContent()` → `configParts()` on the lane contact points; `roomContent()` container; the key also marks locked corridors |
| enemies | `enemy_skeleton_01` (style test; the set waits for the OSRS boss list) | task title → `enemyFor()` → the enemy slot |
| plate chrome | `win_chest_closed/open` | the win plate after the last labyrinth (until `board-plates-and-bosses`) |
| still 0x72 stand-ins (not in the atlas) | `hero_*` team tokens, and the win chest when the atlas lacks it | `client/src/game/art.ts` `STANDIN` from `client/public/tiles/dungeon-ii.png` (CC0, licence beside it) until `team-tokens-pixellab` |

Retired 2026-09-29 (removed from the manifest and `art/gen/`, still in git history): the pre-kit floor,
`wall_h` / `wall_bricks`, `floor_crack/rubble/drain`, `door_closed/open` leaves, `chest_*`, `stairs`,
`gravestone`, the `decor_*` props, `overlay_puddle/pebbles/rune`, and the never-generated marker/item
placeholders (`key_*`, `lock`, `trapdoor`, `portal`, `agility`, `event_*`, `mystery`, `item_*`) — markers
return as `ui_marker_*` through the content kit when they are designed. The Kenney tiny-dungeon sheet and its
index page are gone; only the 0x72 sheet remains for the tokens. Rejected generations live in
`art/gen/candidates/` and are referenced nowhere.

## Global asset generation rules (owner)

- Use strict flat 2D orthographic projection; no perspective, no vanishing point, no receding
  floor, no isometric angle.
- Keep style consistent across all assets; match previously approved assets in palette, scale
  and texture. Assets must be modular and reusable.
- Do not generate full illustrated scenes unless explicitly requested.
- Avoid random clutter, puddles, and props unless explicitly requested.
- Keep the central gameplay area visually clear; favour subtle wear and architectural variation
  over scene dressing.
- Retro Diffusion practicalities: never write "pixel art" in a prompt; `bypass_prompt_expansion`
  on (the enrichment adds props); state a plain white background + `remove_bg` for cut-outs;
  estimate the cost first, one image under $0.25 may go ahead, batches need the owner's OK.
