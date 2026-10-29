# Room kit — visual specification (Epic: Modular Egyptian Maze Room System)

> **Board HD (`art/BOARD-HD.md`) is the current spec for density, palette and detail** — it replaces those rules here;
> projection, grid, slots and the modular assembly below still hold. Half-size parts replaced in the HD round were
> removed in board-hd-09 (2026-10-29).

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
| overlays (retired 2026-10-25) | ≤ 48 × 44 (24 × 22), transparent, 77 pieces (8 big) | edges and corners only, never the centre; five zones (topWall, sideWall, bottomEdge, floor, corner), 0–1 piece per zone; the room's wear level (clean 15% / slightly worn 45% / more weathered 40%) sets how many zones (0 / 2–3 / 4–5); only weathered rooms may take one big piece; the first piece is always a solid mark, never a translucent tint |

- **Wall thickness:** 24 px top (room for the carved band; was 32, owner: too heavy), 16 px on the other three sides.
  Two adjacent cells therefore share a 32 px thick wall (16 + 16), and a doorway through it is a
  48 px wide, 32 px long passage.
- **Doorway:** 48 px wide, centred on its wall. Door pieces are opaque and drawn OVER the wall
  strip, so a wall strip is never sliced; a side is "open" simply by adding the door sprite.
  A door piece is the room floor continuing through the wall between two 2 px joint lines
  (jambs), so the clear passage is 44 px; it needs no generation (built from the floor, 2026-09-28).
  Every side keeps this plain strip; a locked edge is shown by a barrier in the corridor (§Barriers), not in the wall.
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
- `door_top_01`, `door_bottom_01`, `door_left_01`, `door_right_01` (the passage strips) (locked edges: §Barriers; the gate cuts are retired with `barrier-04-wiring`)
- `corridor_horizontal_01`, `corridor_vertical_01`, `corridor_transition_left/right/top/bottom_01`
- `overlay_corridor_crack_01`, `overlay_corridor_rubble_01`, `overlay_corridor_sand_01`
- wear: `overlay_hiero_fade/gap_NN`, `overlay_ledge_crack/block/chip_NN` (topWall); `overlay_wall_crack/corner/chip/streak/discolour/notch_NN` (sideWall); `overlay_bottom_chip/crack/block_NN` (bottomEdge); `overlay_floor_crack/wear/scuff/stain/sand_NN` (floor); `overlay_sand_edge_NN`, `overlay_corner_dust_<corner>`, `overlay_corner_rubble_NN`, `overlay_fragment_NN` (corner); big: `*_long_NN`, `*_wide_NN`, `*_big_NN`, `overlay_collapse_NN` — the set is defined in `scripts/wear-overlays.mjs` — **retired 2026-10-25 (board-hd-05)**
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
- Wear (retired 2026-10-25, board-hd-05): 0–1 overlay per corridor, half of the corridors bare, reusing the small room pieces that
  fit the wall bands (≤ 14 px across) or the floor edge strip (≤ 11 px across), between the end
  blocks, never on the centre line. No props, puddles or centre objects. A corridor must always
  read as passable.
- Fog: a corridor is drawn only for an edge the client knows (`view.edges`); its dim is the
  brighter of its two rooms' states (visited + visited = full, visited + known = known).
  Door-key labels and one-way arrows sit on the corridor, not on the room edge.
- Layering per corridor: base → overlay → transitions → key text / arrow.

## Barriers (owner 2026-10-14 — replace doorways and gates)

A locked edge shows as a **barrier across its corridor**: an emblem over a banded sheet. It needs no doorway piece, so every side's doorway stays the plain `door_*_01` strip (§Grid). The earlier doorway / gate work is retired
(barrier-04): the doorway preview scene, the `gates` room spec and the `GATE_*` code are gone, the `gate_*` and `door_north_01`
sprites sit in `art/gen/candidates/`, and `wall_top_door_01` is out of the atlas (its text map stays, the pipeline serves other kit pieces).

**One master, derived variants (owner: "they all should have 1 master barrier which they get derived from").**
Every barrier is the master with three things swapped. Nothing else may differ:

| derived | what changes | what stays (the master) |
|---|---|---|
| colour | `RAMP` (outline, deep, fill, mid, light, rim, peak) | the sheet's bands, sizes, side view, motion |
| emblem | the gate's own emblem (the shortcut keeps the knot) | the outline / rim-lit / flat-fill language, its place and size, the side squash |

- **Approved look (owner 2026-10-14, "YES YES YES! fantastic!", after three rejected rounds: an RD beam, a shimmering seal, and four OSRS-style concepts):** the OSRS barrier language from https://oldschool.runescape.wiki/w/Barrier. A **Gauntlet-style thorned knot** (oval ring, four-point star, hub, thorns on the diagonals) with a dark outline and a rim lit on its upper-left edges stands over a **Ferox-style sheet of stepped colour bands**, opaque at its bright floor line and fading in 8 steps toward its top. The colour is **ancient violet** (`RAMP` in `scripts/barrier-kit.mjs`).
- **Colour (owner: "can you make the barriers a more dark purple?"):** `RAMP` darkened as a whole: outline #120720, deep #2a0f44, fill #4a1c70, mid #5c2486, light #7034a0, rim #9c5cc4, peak #d6b0ec (was fill #6a2f94, light #9a52c4, rim #c88ce6). The knot's rim and peak stay light enough to read against the sheet.
- **Vertical corridor (north / south):** `barrier_master_v` 44 × 64, the sheet face-on across the corridor floor (29 px + tongues up to ~10, floor line at row 44) with the knot (27 × 29) fully inside it. The sprite grew 8 px top and bottom (was 44 × 48), so its centre (the renderer's anchor) and floor line stay put.
- **Ragged top (owner: "the barrier needs to extend so the icon is fully engulfed … not end as a square on top, some not perfect parts … they should also move independently"):** the sheet's top edge is flame-like tongues (`RAG_FRONT` / `RAG_SIDE` in `scripts/barrier-kit.mjs`), each its own width, height and rhythm (1–3 rises per loop, own phase), over a slow uneven swell of two waves travelling opposite ways. The topmost pixel of each column is drawn at its fractional coverage, so the edge glides, plus a faint rim-tone crest so it reads. Side view: the same idea along the corridor (sheet 20 px + tongues up to ~7, was 18). The top bands are a little stronger (alphas 200 → 46, were → 18) so the edge reads on the floor.
- **Horizontal corridor (west / east):** `barrier_master_h` 48 × 44. The same sheet is seen from the side, angled **straight back** from a floor line down the corridor's centre (x 15), 18 px deep, its top and bottom level with the floor. The **whole** knot lies in its plane, squished to 0.36 (`SIDE_SQUASH`). The cross and hub always stay, because without them it "looks like a different barrier". East is the west sprite mirrored (`scale.x = −1`). A side sheet leans **into the room it guards** (the room the door edge points to; barrier-04).
- **On the board (barrier-04):** every locked door edge next to a visited room draws its gate's barrier at the corridor floor centre (`drawBarrier` in `PixiBoard.tsx`; kind from the door's rune via `barrierKindFor`). Idle frames run on a shared clock and `scene.barriers` keeps each edge's state across redraws, so a redraw never restarts the loop. The dissolve plays only when this browser saw the edge locked and then open (`nextBarrierState`); after that the edge shows nothing. Dev: `/preview?unlock=<s>` opens every door after s seconds.
- **Motion:** 240 frames at 60 fps, a **4-s** loop (owner: slower than the 2-s first take). Two brighter bands rise up the sheet in a **seamless loop** (owner: "there is a color animation going upward, this looks a bit weird … take this in loop"): half a loop apart, each from below the floor line up through the tongues, wrapping round unseen, each with its own light overlay (alpha ≤ 70) so it reads as well at the faint top as low down (before: one band that stalled at the old sheet top, then restarted from the floor); both fade continuously (band alpha and tone blended). The knot **floats like the boss portal, lower and slower**: 0 → 2 → 0 whole screen px on the portal's eased cosine, sampled at its 16 fps, a **2-s float** (two per loop): a pixel step, then ~0.32 s, then the other, 0.68 s holds at the top and bottom (owner: "copy the boss portal" → 6 px / 2 s; "make it go less high" → 4 px / 1.33 s; "now slow down the animation" → 4 px / 2 s; "reduce the height difference by 40%" → 2.4 → 2 whole px). Side view: the same 4 px east. **Why the portal worked and the earlier knots did not:** whole-pixel motion only reads smooth when the steps come fast (≤ ~0.13 s). The portal covers 6 px per second; the knot's "a bit less" (3–4 px over the same 2 s, or an even 3 px) stepped every 0.15–0.38 s, showing each hop. More fps and a sub-pixel blend never touched that. Trade-off: lower or slower both spread the pixel steps; past ~0.2 s per step each hop shows.
- **Dissolve (first take, owner: "try it and i will say if i like it or not"):** a one-shot `barrier_master_<v|h>_x00…x47`, 48 frames at 60 fps = **0.8 s** (owner: "a bit slower"; first take 0.5 s — the phase times below are on the 0.5-s script, stretched ×1.6), starting from idle frame 0 (switch when the idle loop wraps, so nothing pops) and ending empty. 0–0.15 s the knot flares (fill/edge toward the peak tone, outline lifted but still dark, so the shape holds); 0.10–0.35 s it breaks into 7 wedges that drift apart and up (each its own speed), fading; 0.05–0.45 s the sheet's top sinks as one slow wavy edge and the sheet fades; 0.35–0.50 s the floor line goes last. Preview: on `/preview?scene=barrier` every idle loop ends in the dissolve, then 1 s open, then the barrier is back. Atlas is now 1024 × 4096.
- **Placement:** centred on the corridor floor (`corridorFloorCentre`), on the board's `contents` layer. One per known locked edge.
- **Derived variants (barrier-02):** another ramp + the gate's own emblem in the same outline / rim language (same 27 × 29 box, centre and side squash). Sheet, sizes, side view, motion and dissolve stay the master's.
- **Built as layers (barrier-02):** `scripts/barrier-kit.mjs` bakes, per gate kind, the sheet (`barrier_sheet_<kind>_<v|h>_f000…119` + `_x00…23`, the master's sheet mapped onto the gate's ramp by luminance), the emblem at rest + two breathing overlays (`barrier_emblem_<kind>_<v|h>`, `_mid`, `_light`) and the emblem's dissolve (`_x00…23`). `client/src/game/barrier.ts` (`makeBarrier`) lays the emblem over the sheet, moves it by the bob and fades the overlays in code. Shortcut layers recompose the approved master to within 1 colour step (`barrier.test.ts`). The sheet frames are baked **cropped to their used area** (`SHEET_CROP`: face-on 44 × 42 at y 4, side 29 × 44 at x 14) and placed at that offset in code; the kit refuses to crop a drawn pixel. Baked at **30 fps** (every 2nd frame of the 60-fps timeline) so all gates fit the 1024 × 4096 atlas. Runtime recolouring of one purple sheet was tried and dropped: swapping a fresh texture in during the board's start-up stalled the headless renderer for minutes.
- **States:** locked (the idle loop) → **dissolving** (the 0.8-s one-shot, approved) → gone (a plain corridor).
- **Retired:** the RD beam, the seal v2 and concepts 1 / 3 / 4 + colourways a / b / d are in `art/gen/candidates/` (`barrier/barrier-concepts.mjs` generated the concepts).
- **Preview:** `/preview?scene=barrier` (dev, `BARRIER_PREVIEW`) locks all four corridors of the middle room. The live board is unchanged until barrier-04.

**Variants (one per gate kind; the metal tiers are gone, owner 2026-10-14):**

| gate | edge | opened by | colour | glyph |
|---|---|---|---|---|
| uncleared (art id `shortcut`) | every plain corridor next to a room the team has not cleared — passable, not a lock; dissolves once both rooms are cleared (owner 2026-10-15; the shortcut barriers and the Shortcut Rune are gone) | clearing the rooms | **the approved purple master** (owner 2026-10-14) | the knot |
| vault | the vault's door | Vault Rune / Null Shard (chance) | **amber** (`AMBER`: fill #6e420c, light #a2661a, rim #cc9238) — built | **eye**: a bold lens lid, an iris with a slit pupil, the knot's spikes and thorns — built |
| crypt | the bone door | Bone Rune only | **bone grey** (`GREY`: fill #2a2b32, light #42444d, rim #7a7c86, peak #c4c4ca; darkened once on the owner's ask) — built; bone-green was rejected ("looks like a poison room") | **crossed femurs**: two long bones in an X, knobbed ends on the knot's thorn diagonals, the bone rising right on top with an outline gap, a shine down its middle — built (the skull and crossbones was rejected with the green) |
| challenge | a Challenge Door | its Combat Achievement (no item) | **crimson** (`CRIMSON`: fill #58121c, light #86202e, rim #c24c56, peak #f0b4ae) — built | **crossed swords**, points up and hilts down (unlike the crypt's femurs): 5-px blades with a fuller and a tapered point, guard, grip, round pommel; the up-right sword on top — built |

Colours and glyphs are proposals until the owner judges the master + the first variant in a real corridor.

**Runes = the openers (owner: "some kind of rune stone which looks different per different gate").** There is no
lock, so the keys become rune stones with **one master stone** too: the same stone body, carrying the colour and
glyph of the barrier it opens. That keeps the link readable on the hotbar. The icons follow the item-icon rules and go
through the sprite-prompt skill (RD prompts, stop before generating).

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
| ~~wear overlays~~ | retired 2026-10-25 (board-hd-05) | the board draws no wear; ambience: `sconceParts()`, `sandTrickle.ts`, `scarab.ts` |
| room content | `content_entrance_01`, `content_chest_01`, `content_chest_open_01` | `resolveContent()` → `configParts()` on the lane contact points; `roomContent()` container; the key also marks locked corridors |
| enemies | `enemy_skeleton_01` (style test; the set waits for the OSRS boss list) | task title → `enemyFor()` → the enemy slot |
| plate chrome | `win_chest_closed/open` | the win plate after the last labyrinth (until `board-plates-and-bosses`) |
| still 0x72 stand-ins (not in the atlas) | `hero_*` team tokens, and the win chest when the atlas lacks it | `client/src/game/art.ts` `STANDIN` from `client/public/tiles/dungeon-ii.png` (CC0, licence beside it) until `team-characters-roster` |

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
