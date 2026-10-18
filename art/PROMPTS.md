# Board tileset — generation prompts (Retro Diffusion)

Owner generates, Claude packs. Every tile below has a row in `art/manifest.json`; the file name is
what `npm run art:build` looks for under `art/gen/`.

## Workflow

Claude can run these itself through the Retro Diffusion MCP (`create_inference`) — prices are
tiny (single tile $0.025–0.03, RD Pro props ~$0.18) but it is real money: estimate first, batches
need the owner's OK. Manual route:

1. Generate in the Retro Diffusion web app with the settings in the table (style, size, tiling,
   background removal). Reuse the **same seed** for a batch so the pieces match.
2. Download the result at **native size** (no "upscaled" export). If the app only offers an
   upscaled PNG that is fine too: the build script detects an integer upscale and reverses it, and
   warns when the blocks are not clean (which means smoothing happened, then re-export).
3. Save as `art/gen/<file>` from the table. Run `npm run art:build`. Refresh the dev URL: the new
   tiles show up wherever the stand-in used to be. Missing tiles keep their stand-in.
4. Commit `art/gen/*` together with the rebuilt `client/public/tiles/runecrawl-32.*`.

Optional per-theme hand-made variant: `art/gen/<theme>/<file>` (theme = `toa`, `cox`, `tob`)
overrides the automatic recolour for that theme only.

## House style (paste at the start of every prompt)

> 32px pixel art, top-down dungeon tile, clean single-pixel dark outline, limited 12-colour
> palette, flat shading with one highlight and one shadow step, no anti-aliasing, no blur, no text

Structural tiles (floor, walls, arches) are generated **once in neutral grey stone**: the build
script recolours them per theme by mapping brightness onto each theme's ramp (sandstone /
mossy grey-green / blood-red purple). Keep them low-saturation and mid-contrast so the ramps have
room. Props (doors, chests, keys, markers) are generated in colour and are shared by all themes.

Sizes are native pixels. "Cut-out" = generate on a plain white background and remove it
(`remove_bg`). Style ids are the API's: `rd_tile__single_tile` (surfaces, 16–64px, tiles on its
own — it REJECTS the tile_x/tile_y flags, so check seams on a 2×2 repeat; one in three came out
with a visible seam), `rd_tile__tile_object` (props 16–96px, cheap), `rd_pro__topdown` /
`rd_pro__default` (props, higher quality, ~6× the price, take `reference_images`),
`rd_pro__pixelate` (convert a wiki render), `rd_tile__scene_object` (64–384px plates/bosses).
Never write "pixel art" in a prompt: the style handles rendering. Describe the subject only.

## Batch 1 — structure (recoloured per theme by the script)

| file | size | style | tiling | prompt (after the house style) |
|---|---|---|---|---|
| `floor.png` ✅ | 64×64 | `rd_tile__single_tile` | — | **done (seed 7, take 1):** dungeon floor of large flat irregular flagstones, polygonal paving slabs with thin dark gaps between them, dusty worn grey stone, a small crack and a pebble, seen from directly above, even lighting — came out as fine cobble; "flagstone" prompts tend to produce brick courses |
| `floor_b.png` (optional) | 64×64 | `rd_tile__single_tile` | — | same with a different seed: a drain grate in one corner, a bone fragment, slightly more cracks |
| `wall_h.png` ✅ | 32×16 → ×2 | `rd_tile__single_tile` | — | **done (seed 11, take 2):** smooth flat top surface of a thick stone wall seen from directly above, light grey worn stone with faint scratches, almost plain — the CAP; vertical columns are this rotated |
| `wall_bricks.png` ✅ | 32×16 → ×2 | `rd_tile__single_tile` | — | **done (seed 11, take 1):** top surface of a thick dungeon wall, a horizontal band of large grey stone blocks with dark mortar joints, three blocks across — the renderer tiles it as the 44px brick face (darkened in code, shadow at the foot) and as the perspective side faces |
| `wall_v.png` (optional) | 32×64 | `rd_tile__single_tile` | — | the same wall running top to bottom (skip it: the script rotates wall_h if missing) |
| ~~`arch_h.png`~~ | — | — | — | **not needed**: doorways are code-drawn stone rings on the face (reference look), 2026-09-28 |

## Batch 2 — doors, chests, start, gravestone (shared colour props, cut-out)

Style: `rd_tile__tile_object` first (cheap); redo a piece in `rd_pro__topdown` only if it reads badly.

| file | size | style | prompt |
|---|---|---|---|
| `door_closed.png` | 32×32 | tile_object | heavy closed wooden dungeon door with iron bands and a large keyhole, seen from the front, dark oak, small rivets |
| `door_open.png` | 32×32 | tile_object | the same wooden door swung open, dark doorway visible behind it |
| `chest_closed.png` | 32×32 | tile_object | closed wooden treasure chest with gold trim and an iron lock, three-quarter view, RuneScape style |
| `chest_open.png` | 32×32 | tile_object | the same treasure chest open and empty, lid up, dark interior |
| `chest_mimic.png` | 32×32 | tile_object | the same treasure chest as a mimic: lid half open with sharp teeth and a red tongue, one eye |
| `win_chest_closed.png` | 64×64 | tile_object | ornate golden treasure chest with purple gems and glowing edges, closed, prize chest |
| `win_chest_open.png` | 64×64 | tile_object | the same golden chest wide open, overflowing with gold coins and gems, glowing |
| `stairs.png` | 32×32 | tile_object | stone stairs descending into darkness seen from above, dungeon entrance |
| `gravestone.png` | 32×32 | tile_object | small grey stone gravestone with a cross, cracked, tiny grass tufts at the base, RuneScape gravestone |

## Batch 3 — markers and item icons (32×32, cut-out, style `rd_tile__tile_object`)

| file | prompt |
|---|---|
| `key_bronze.png` | old-fashioned bronze dungeon key, simple silhouette, readable at small size |
| `key_iron.png` | the same key in dark iron |
| `key_steel.png` | the same key in bright polished steel |
| `lock.png` | iron padlock, closed, front view |
| `trapdoor.png` | wooden trapdoor in a stone floor seen from above, iron ring handle, half open showing darkness |
| `portal.png` | small swirling purple magic portal seen from above, glowing edge, fairy ring |
| `agility.png` | coiled rope with a wooden peg, agility shortcut icon |
| `event_genie.png` | golden magic lamp with a wisp of blue smoke |
| `event_chicken.png` | evil black chicken with red glowing eyes, front view |
| `event_forester.png` | green forester hat with a feather and a small axe |
| `mystery.png` | large yellow question mark on a dark rune stone, mysterious |
| `item_shield.png` | round wooden shield with an iron rim and boss |
| `item_dash.png` | pair of leather boots with small yellow speed lines |
| `item_skip.png` | hourglass with golden sand, tipped slightly |
| `item_clairvoyance.png` | crystal ball on a small stand, glowing blue |
| `item_steal.png` | black leather gloved hand grabbing a small coin pouch |

## Batch 4 — room decor (32×32 cut-outs, `rd_tile__tile_object`, ~$0.40)

Scattered per room from a fixed seed (1–3 per visited cell, in slots that avoid the art zone and
the label band; some sit on the back wall's face). This is what stops every room looking the same
before the per-task boss art exists.

| file | prompt |
|---|---|
| `decor_bones.png` | a few scattered old bones and a rib cage on the ground |
| `decor_skulls.png` | a small pile of three skulls |
| `decor_rubble.png` | a heap of broken grey stone rubble |
| `decor_puddle.png` | a shallow dark water puddle with a faint reflection, seen from above |
| `decor_crack.png` | a long crack in a stone floor, seen from above |
| `decor_web.png` | a dusty cobweb in a corner |
| `decor_barrel.png` | an old wooden barrel with iron hoops |
| `decor_crate.png` | a broken wooden crate |
| `decor_torch.png` | a wall-mounted iron torch with a small flame (goes on the back wall face) |
| `decor_banner.png` | a torn red cloth banner hanging from an iron rod (back wall face) |
| `decor_chains.png` | rusty iron chains and a shackle hanging from a wall (back wall face) |
| `decor_mushrooms.png` | a small cluster of pale cave mushrooms |
| `decor_sand.png` | a low drift of golden sand (ToA only) |
| `decor_moss.png` | a patch of green moss with tiny ferns (CoX only) |
| `decor_blood.png` | a dark dried blood stain on stone (ToB only) |
| `decor_candles.png` | three melted candles on the floor with small flames |

## Batch 5 — room variation, floors only ✅ (2026-09-28, $0.21)

Research: the reference never varies its walls; rooms differ by a lighter worn patch on the floor
(code-drawn from the room hash), floor scatter, tint and the illustration.

| file | size | style | prompt / result |
|---|---|---|---|
| `floor_crack.png`, `floor_rubble.png`, `floor_drain.png` ✅ | 32×32 → ×2 | `rd_tile__tile_variation`, `input_image` = `floor.png`, strength 0.5, seed 7, 4 images ($0.098) | "worn dungeon floor: a long jagged crack across the flagstones, chipped slab edges, a few small loose pebbles, same stone and colours" — variations 1–3 installed (take 0 in candidates); each is split into quadrants and 0–2 tiles per room are swapped |
| `overlay_puddle.png` ✅ | 64×48 cut-out | `rd_tile__tile_object`, seed 21 | a shallow dark puddle of still water on a dungeon stone floor seen from directly above, irregular outline, faint grey reflection |
| `overlay_pebbles.png` ✅ | 64×48 cut-out | `rd_tile__tile_object`, seed 22 | a loose scatter of small grey stones and pebbles on the ground seen from directly above (came out as a heap; usable, tinted down) |
| ~~`overlay_slab.png`~~ | 64×48 | seed 23 | cracked slab — a 2×2 grey box, rejected (candidates/overlay-slab-box.png) |
| `overlay_rune.png` ✅ | 64×48 cut-out | `rd_tile__tile_object`, seed 24 | an old circular stone floor mosaic with a faded carved rune symbol, worn grey stone, seen from directly above |

Overlays go in one room in four at 0.75 scale, tinted 0.7, on the floor strip below the face.

## Batch 6 — ToA base room + wear overlays (owner brief, 2026-09-28) ✅ base room

**Rule (owner):** never ask Retro Diffusion for complete room variants. One clean reusable base room
first, approved on the board; then individual transparent overlays (structural wear, not props),
each generated on its own and composed procedurally in PixiJS. The centre of every room stays clear.
Only the ToA labyrinth is shown while this is worked out (`LABYRINTHS_SHOWN = 1`).

### Base room — `room_base.png` ✅ (80×64 → ×2 = 160×128, one complete room per cell)

| take | style / size / seed | result |
|---|---|---|
| 1 | `rd_pro__topdown` 76×60, seed 41, prompt verbatim | clean, no frame, but the wall took 55% of the height (floor 20px too short) — `candidates/room-base-76x60-take1.png` |
| 2 | 76×88, seed 41, take 1 as `reference_images` | drew a room border on the right + bottom — `candidates/room-base-76x88-take2-framed.png` |
| 3 | 112×96, seed 41, take 1 as reference, "cropped detail, continues beyond all four edges" | 8px beige frame + a diagonal shadow wedge on the left; interior clean. **Installed** = crop cols 28–103 × rows 25–84 (76×60: 22 rows face = one block course + carved band + shadow, 38 rows floor), shadow-wedge pixels in the first 14 columns mapped back to their lit palette colours (27-colour image, 189 px remapped). Raw: `candidates/room-base-112x96-take3-raw.png` |

| 4 ✅ | `rd_pro__topdown` **80×64** (= the whole 160×128 cell at ×2), seed 41, no reference | **Owner: take 3 was too light for a dungeon.** Dark take: a complete room — brick wall tops on all four sides, back-wall face with a hieroglyph band, dim flagstone floor, a doorway notch in the front wall the prompt did not ask for. **Installed as `room_base.png`** (raw, uncropped). 6× preview served at `/art/room-dark-x6.png` on the dev URL. Light take kept as `candidates/room-base-light-76x60-installed-once.png` |

| 5 | 80×64, seed 41, take 4 as reference, prompt spelling out the flat top-down convention (straight side walls, thin solid front wall, flat evenly lit floor) | **Owner: take 4 reads as slanted towards the back.** Take 5 got the floor flat and evenly lit but is not a room: only a left wall, no right wall, a bright notched bottom band — `candidates/room-base-80x64-take5-flat-noRightWall.png`. $0.18, balance ≈ $0.38 |
| 4 fixed ✅ | free, procedural | The slant cues in take 4 were the front-wall notch (trapezoid), the glow under the back wall and the darker floor corners. Fixed by hand on the raw take (`candidates/room-base-80x64-take4-dark-raw.png`): notch cols 30–48 × rows 55–63 filled with copied wall blocks (joint at col 41), floor glow `#7a5d3f` → `#6c573e` and corner shade `#4e4037` → `#5b4a3a` inside the floor rect. **Installed as `room_base.png`.** |

| 6 ✅ | 80×64, seed 41, take 4 as reference, owner's orthographic direction | **Owner: flat 2D orthographic map cell, no perspective; a back-wall band with Egyptian decoration along the top edge as a flat boundary, a flat rectangular floor.** Result: a block band + three hieroglyph strips (rows 0–26 → 54px), a flat brick-pattern flagstone floor with straight joints (rows 27–63), no side/front walls, very dark (floor lum ≈ 37). **Installed as `room_base.png`**; `FLOOR_TOP = 54`, floor to the cell edges. Take 4-fixed kept as `candidates/room-base-80x64-take4-dark-fixed.png`. $0.18, balance ≈ $0.20 |

Prompt (take 6, orthographic): *A flat 2D orthographic game-map room tile of an ancient Egyptian tomb, filling
the picture edge to edge. No perspective, nothing recedes into the distance, no vanishing point, no depth.
The playable floor is a flat rectangular area of worn dusty dark sandstone flagstones with straight parallel
joints, evenly lit from edge to edge. Along the top edge of the room runs a flat back wall strip: a
horizontal band of dark sandstone blocks with a carved hieroglyph border, reading as the flat top boundary
of the room, not as a deep wall in a 3D scene. The room feels like a 2D map cell, not like a camera looking
into an interior space. Dim and gloomy: dark shadowed sandstone, deep brown shadows, muted dusty ochre, low
light. Completely empty: no objects, no statues, no props, no torches, no doorway, no cracks, nothing on the
floor.*

Prompt (take 4, dark): *A single small empty room of an ancient Egyptian tomb deep underground, seen from
above at a slight angle, the room filling the whole picture edge to edge. Thick sandstone block walls on
all four sides with thin dark mortar joints, a faded carved border band along the back wall, enclosing a
worn dusty flagstone floor. Dim and gloomy: dark shadowed sandstone, deep brown shadows, muted dusty
ochre, low light, only faint warm light from above. Completely empty, no objects, no statues, no props,
no torches, no doorway, no cracks, nothing on the floor.* — $0.18, balance ≈ $0.56.

**Clean start (owner, 2026-09-28):** the renderer draws nothing structural any more — no caps, faces,
dividers, columns, arches, props, worn patches or floor tiles. A cell is the base room image + label +
token; doorways, wear, markers and task art all come later as overlays on top of it. The old tiles stay
in `art/gen/` and in the atlas but nothing uses them.

Prompt (take 3, light, superseded): *A cropped close-up detail of the inside of an ancient Egyptian tomb seen from above at a
slight angle. The top third of the image is a flat wall of large sandstone blocks with thin dark mortar
joints, ending in a narrow faded carved border band, in shadow. The bottom two thirds of the image is a
worn dusty sandstone flagstone floor with thin joints, plain and quiet, slightly uneven tones. The wall
and the floor continue beyond all four edges of the picture: no border, no frame, no outer edge, no
doorway. Warm sandstone, dusty beige, muted brown, dark shadow tones. Completely empty, no objects, no
statues, no props, no torches, nothing on the floor. Consistent light from the top left.*
`bypass_prompt_expansion: true` (the enrichment adds props). $0.18 per take, $0.54 for the three.

Learned: RD Pro frames a "room" when the canvas is taller than wide; asking for a *cropped detail* that
continues past the edges and cropping the interior is the reliable way. Generated in colour (not
neutral grey + recolour): the manifest entry is shared, `scale: 2`, `optional`.

### Overlays — NOT generated yet (next step, after the base room is approved)

Each one a separate cut-out on a plain white background, `remove_bg`, same palette / lighting /
perspective as the base room (pass `room_base.png` as a reference image), generated **one at a time**
and judged on the board before the next. Categories from the brief; sizes are native (×2 on the board):

| category | goes | examples (one file each, `overlay_<category>_<n>.png`) |
|---|---|---|
| wall (on the 44px face) | anywhere along the face, never over an arch | small crack; larger branching crack; chipped block; missing block corner; slight erosion; faded carving; very subtle worn hieroglyph section |
| corner / edge (foot of the face or beside a divider) | in a corner or against a wall, never in the middle 60% | broken pillar base; pillar fragments; small rubble pile; fallen sandstone block; cracked corner masonry; sand drift along a wall edge |
| floor (on the flagstones) | edge band of the floor only | small crack; broken tile section; small worn patch; very subtle sand scatter; minor discoloration |
| architectural | on the face | broken column fragment; damaged trim; small recessed niche; partially broken decorative border; cracked lintel |

Never: puddles, water, barrels, crates, furniture, treasure, weapons, bones, enemies, statues, urns,
plants, floor torches, colourful objects, clutter, gameplay/interactable objects.

Placement (procedural, from the room hash, in `PixiBoard.tsx`): per room 0–1 wall + 0–1 corner + 0–1
floor detail; 25% of rooms get nothing; the middle 60% of the room stays clear; two overlays never
overlap significantly (bounding boxes); avoid two large details close together.

## Batch 7 — Room kit (epic "Modular Egyptian Maze Room System", owner, 2026-09-28)

Spec: `art/ROOM-KIT.md` (Ticket 0). Rooms are assembled from parts; one part per generation, judged on
the board before the next. Batch 6 (one painted room per cell) is superseded; its takes stay in
`art/gen/candidates/`.

### Ticket 1 — `floor_base_01.png` ✅ (64×64 authored → 128×128, seamless)

| take | style / size / seed | result |
|---|---|---|
| 1 | `rd_tile__single_tile` 64×64, seed 7 (two 502 `inference_failed` errors first with `tile_x/tile_y` on — not charged; the style tiles on its own, drop the flags) | bright sandy running-bond bricks, mean lum 175, far too light for a dungeon — `candidates/floor-base-take1-light-bricks.png`, $0.03 |
| 2 ✅ | same prompt with "large square flagstone slabs … dim low tomb light, dark dusty brown", seed 11, **`input_palette` = the 8 spec colours** | dark warm flagstones of mixed slab sizes, 6 colours (`#a7875a #997848 #896a3e #795c36 #624826 #4d3820`), mean lum 123, tiles cleanly. $0.03, balance $10.14 |
| 2 dark ✅ | free, procedural | Owner: "a bit darker, it's a dungeon". Take 2 remapped ×0.70 (green ×0.97, blue ×0.92 so it warms as it darkens): `#a7875a→#755c3a #997848→#6b512e #896a3e→#604828 #795c36→#553e23 #624826→#453118 #4d3820→#362615`, mean lum 84. **Installed as `floor_base_01.png`**; the lum-123 original is `candidates/floor-base-take2-lum123.png`. These six colours are the kit palette from here on (`input_palette` for every later part). |

Prompt (take 2): *Worn ancient Egyptian tomb floor of large square sandstone flagstone slabs seen straight
from above, flat top-down, no perspective, no vanishing point, no walls, no objects, no props, no puddles,
no clutter. Mostly empty and visually quiet: subtle worn stone texture, faint straight joints between the
slabs, a few tiny chips, dim low tomb light, dark dusty brown sandstone, deep brown joints, low contrast.*
`bypass_prompt_expansion: true`. The palette image (`#2c1f10 #3a2a16 #4e3820 #634826 #7a5c36 #8a6a3e
#9a7848 #a8875a`, 4px swatches) is rebuilt from the spec when needed.

Learned: `input_palette` is the consistency lever for the kit — the output used only the palette's
tones. Use it (or the approved floor as `reference_images` on RD Pro styles) for every later part.

### Ticket 2 — `floor_base_02.png`, `floor_base_03.png` ✅ (variants, 64×64 authored)

`rd_tile__tile_variation` 64×64, `input_image` = the darkened `floor_base_01`, `strength 0.45`, `num_images 2`,
seed 23, the six kit colours as `input_palette`, prompt: *the same worn sandstone flagstone floor with
slightly different wear: a few faint cracks in some slabs, small chipped corners, subtle patches of lighter
and darker stone, same slab layout, same colours.* Result: two floors in exactly the kit palette (6 and 5
colours, lum 84–85) with re-laid slab joints (02 a regular running bond, 03 mixed slabs) — the "same
layout" part of the prompt was not kept, but the style, tone and scale are identical, which is what the
ticket asks for. Both installed; the board picks a variant per room from an FNV hash of the room id.
Side-by-side preview at `/art/kit-floor-variants-x4.png`. $0.059, balance $10.08.

### Ticket 3 — `wall_top_01.png` ✅ (64×16 authored → 128×32, the strip between the top corners)

Palette for walls = the six floor colours + `#2c1f10` (joints) + `#8a6a3e` (block edges), 8 swatches as `input_palette`.

| take | style / size / seed | result |
|---|---|---|
| 1 | `rd_tile__single_tile` 64×16, seed 31, palette | a plain speckled band, no blocks, no joints, no carving — the texture style cannot do structure. `candidates/wall-top-take1-single-tile-noise.png`, $0.025 |
| 2 | `rd_tile__tile_object` 64×16, seed 31, palette | a row of loose rounded boulders with transparent gaps, no border — an "object", not masonry. `candidates/wall-top-take2-tile-object-boulders.png`, $0.025 |
| 3 ✅ | **`rd_pro__topdown` 64×16**, seed 31, palette, `floor_base_01` as `reference_images` | a carved hieroglyph border (rows 0–6) over a dark joint and one course of rectangular blocks (rows 8–15), 8 colours all from the palette, lum 87, fills edge to edge. **Installed.** $0.18, balance $9.85 |

Prompt (take 3): *A flat horizontal band of ancient Egyptian tomb wall masonry filling the whole image edge to
edge, drawn as the top border of a 2D map room: one course of large rectangular worn sandstone blocks
separated by thin dark mortar joints, with a thin carved hieroglyphic border running along the top edge of
the band. A few small cracks and chipped block corners. Strictly flat and orthographic, no perspective, no
vanishing point, no floor, no objects, no props, no background. Dim tomb light, dark dusty sandstone, muted
brown.* `bypass_prompt_expansion: true`.

Owner feedback on take 3 (2026-09-28), all fixed procedurally, free: (1) band too tall/heavy → cropped
16 → 12 rows (−25%: border rows 0–7 kept, block rows 10–13 dropped, last row made a solid `#2c1f10` base
line), `WALL_TOP = 24`; uncropped strip in `candidates/wall-top-take3-16rows-uncropped.png`. (2) floor a bit
busy → all three floors pulled to 65% contrast around their mean (lum unchanged at 84; originals in
`candidates/floor-base-0N-before-calm.png`). (3) the floor "just ends" at the bottom → the bottom border is
ticket 5, a separate piece. (4) wall/floor transition → the solid base line.

Learned: **structured pieces (walls, corners, doors, transitions) need RD Pro** ($0.18; the palette lock
keeps them in the kit); the cheap `rd_tile__*` styles are for textures (floors) and small cut-outs (overlays).

### Ticket 4 — `wall_left_01.png`, `wall_right_01.png` ✅ (8×60 authored → 16×120)

`rd_pro__topdown` **12×64** (RD Pro's minimum side is 12), seed 31, wall palette, `wall_top_01` as
`reference_images`: a single column of stacked plain blocks with dark joints every ~12 rows and a half-joint
in column 8. Cropped to columns 0–7 × rows 2–61, the floor-side column set to the solid `#2c1f10` base line
(as on the top strip); the right strip is the left one mirrored. Raw take in
`candidates/wall-side-take1-12x64-raw.png`. $0.18, balance $9.67.

Prompt: *A narrow vertical band of ancient Egyptian tomb wall masonry filling the whole image edge to edge,
drawn as the left border of a 2D map room: a single column of stacked rectangular worn sandstone blocks
separated by thin dark mortar joints, plain blocks without carvings, a few small chips. Strictly flat and
orthographic, no perspective, no vanishing point, no floor, no objects, no props, no background. Dim tomb
light, dark dusty sandstone, muted brown.* `bypass_prompt_expansion: true`.

### Ticket 5 — `wall_bottom_01.png` ✅ (64×8 authored → 128×16), free

Derived, not generated: the raw side-wall take (`candidates/wall-side-take1-12x64-raw.png`, columns 0–7)
rotated 90° counter-clockwise so the floor-side base line becomes the top row (set solid `#2c1f10`). A row of
plain blocks ~12 wide with dark joints, identical masonry to the side strips. Drawn over the floor's last
8 authored rows at (16,144).

### Ticket 6 — `corner_tl/tr/bl/br_01.png` ✅ (8×12 and 8×8 authored), free

Cut from the raw side-wall take: top corners = block rows 9–18 + the joint rows 19–20 (so a joint separates
them from the side strip below), bottom corners = a joint row + block rows; the column facing the top /
bottom strip is a solid `#2c1f10` joint. Right corners are mirrors. Drawn at the four cell corners over the
placeholder band; the frame is now closed on all sides.

### Ticket 7 — `door_top/bottom/left/right_01.png` ✅ (24×12, 24×8, 8×24 authored), free

Built, not generated: each piece is the room floor (`floor_base_01`, the slice that continues the cell's
own floor) running through the wall thickness between two solid `#2c1f10` joint lines (the jambs), so the
clear passage is 22 authored = 44 px and the corridor floor is sized to match. Generating "a doorway" with
RD Pro risks arches and perspective for no gain; decorated frames stay optional (`doorframe_*`). The board
draws a door piece on every connected side of a known room (`DOORS` in `PixiBoard.tsx`).

### Corridor kit 1 — `corridor_horizontal_01.png` ✅ (24×40 authored → 48×80), free

Derived: rows 0–8 = an outer joint row + the bottom-wall masonry flipped (blocks) + the solid base line
facing the floor; rows 9–30 = 22 rows of `floor_base_01` (its middle band); rows 31–39 = the mirror. So the
corridor floor (44 px) sits exactly between the door pieces' jambs and the walls are the room walls'
masonry. Generated corridor masonry (RD Pro, $0.18) stays an option if the owner wants corridors to read
differently from rooms.

### Corridor kit 2 — `corridor_vertical_01.png` ✅ (40×24 authored → 80×48), free

The horizontal corridor rotated 90° clockwise: the wall bands become the left/right bands with their base
lines facing the floor and the blocks stacked like the side walls. Drawn at (40, 160) from the north room.
Two-rooms-per-axis preview: `/art/kit-corridors-x3.png`.

### Corridor kit 3 — `corridor_transition_left/right/top/bottom_01.png` ✅ (8×40 / 40×8 authored), free

End blocks cut from the corridor's own wall bands (first 8 columns, rows 0–8 and 31–39) with a solid joint
on the corridor side, transparent over the floor rows; right = mirror, top/bottom = rotations. Drawn over
both ends of every corridor (`corridorParts()` returns base + two transitions), so each wall band ends in a
tidy jamb block against the room wall instead of a cut block.

### Ticket 9 — wear overlay set ✅ 77 pieces, three wear levels (owner 2026-09-28, two rounds)

Everything is produced/registered by `node scripts/wear-overlays.mjs` (→ `art/gen/overlay_*.png`,
`client/src/game/wearOverlays.json`, the manifest block). Sizes are authored px (×2 on the board).
Round 1 ("many small subtle variants, three categories") gave 41 pieces; round 2 ("three wear levels,
more variation types per zone, a few bigger pieces") reorganised them into **five zones** and added 36.

| zone | pieces (small) | big |
|---|---|---|
| **topWall** (17) | 4 faded carvings, 4 missing glyphs (`hiero_gap`), 3 ledge cracks, 2 tinted ledge blocks, 3 ledge chips | 1 wide faded border (17×7) |
| **sideWall** (17) | 4 vertical cracks, 4 damaged block corners, 2 chips, 2 damp streaks, 2 discolourations, 2 missing-chunk notches | 1 long branching crack (6×16) |
| **bottomEdge** (7) | 3 chips, 2 cracks, 2 tinted blocks | — |
| **floor** (19) | 6 cracks, 4 worn patches, 2 scuffs, 2 dark stains, 2 sand scatters | 2 long cracks (22×6 / 6×22), 1 big worn patch (20×9) |
| **corner** (17) | 3 sand strips, 4 corner dusts (one per corner), 4 rubble edges, 3 fragments | 1 big sand drift (24×6), 2 collapses (two cut-outs overlapped + grit, ≤ 12×12) |

The owner's groupings are exported too: `wallDamage` = topWall + sideWall + bottomEdge (41),
`floorDamage` (19), `cornerDamage` (17). Generated pieces (rubble/fragments, `rd_tile__tile_object`
16×16, wall palette, `remove_bg`, cropped): rubble_01 seed 42 ($0.023), rubble_02–04 seed 43 ×3 ($0.07,
prompt: *Three or four small chunks of broken sandstone with a little grit, scattered sparsely and lying
flat on the ground, seen flat from straight above, dusty brown stone, small and unobtrusive, nothing else,
on a plain white background*), fragment_01–03 seed 44 ×3 ($0.07, prompt: *A single small broken fragment
of carved sandstone architecture lying flat on the ground, seen flat from straight above: a chipped piece
of a column drum or a corner of a carved block with a faint groove, dusty brown stone, small, nothing
else, on a plain white background*). Balance $9.49. Rejected: "a thin jagged crack" as a cut-out → a
light rock blob ($0.023, `candidates/overlay-wall-crack-take1-tile-object-blob.png`).

**Wear levels** (`wearLevelFor()` in `roomKit.ts`): clean 15% (nothing), slightly worn 45% (2–3 zones),
more weathered 40% (4–5 zones, and one of them may take a big piece). The owner found the board too quiet
twice (at 30/45/25 with 1–2 / 3–4 zones, then at 20/45/35): besides the shares, translucent pieces were
strengthened (stains, tinted blocks, streaks, corner dust), the line pieces lengthened (cracks 13–20 px,
chips/corners/notches one size up, denser lit edge) and a decorated room's first piece is always a solid
'mark' (crack, chip, rubble…) rather than a 'tint', so its wear reads at 1× under fog. Zones are a hash-ordered
permutation per room; each zone takes one piece from a slot family (border / ledge / side columns /
bottom band / floor edge band / floor corners / wall foot), never the centre 60%, a doorway or another
piece. Sheet: `/art/kit-wear-x3.png` (rows: clean, worn, worn, weathered; strip of every piece).

### Corridor kit 5 — corridor wear ✅ (no new pieces)

`corridorOverlayParts()` in `roomKit.ts` reuses the small room pieces that fit a corridor: ledge / bottom-band
/ side-column pieces up to 14 px across on the 18 px wall bands, floor pieces up to 11 px across on the
floor's edge strip, all short enough to sit between the transition end blocks. Per corridor 0–1 piece, half
the corridors bare, never on the floor's centre line. The three dedicated pieces the ticket named
(`overlay_corridor_crack/rubble/sand_01`) are not needed.

## Later batches (other tickets)

- `board-plates-and-bosses`: three background plates (roof + frame + alcove) and the three raid
  bosses (image-to-image from the OSRS Wiki render).
- `cell-task-illustrations`: one 48×48 boss/monster per task, image-to-image from the wiki render.
- `team-tokens-pixellab`: character roster in PixelLab, not here.

## Batch 8 — Content kit (`art/CONTENT-KIT.md`, tickets `content-kit-01…12`)

Sprites placed inside rooms: entrance, chest, key, rewards, enemies, markers. Recipe (spec §7):
`rd_pro__topdown`, authored size (min 12), `input_palette` = the spec's palette table, `reference_images`
= a kit room crop + every approved content sprite, `bypass_prompt_expansion: true`, plain white background +
`remove_bg`, then `node scripts/content-check.mjs art/gen/<name>.png` (rules §8.2–5), then in a room on
`/preview`. One prototype per category, approved before variants. Log every take below.

| ticket | asset | style / size | prompt | cost | verdict |
|---|---|---|---|---|---|
| 01 | — (spec + checker only) | — | — | $0 | old stand-ins measured: stairs / chest_closed / gravestone all FAIL (cold greys, near-black outlines, 24–29 colours, sat 1.0, 1× density); all kit parts PASS |
| 02 | `content_entrance_01` take 1 | `rd_pro__topdown` 20×16, palette swatch, reference = 80×80 kit room crop, seed 1101, `remove_bg`, bypass expansion | "a flat top-down map symbol of a rectangular stone stairway descending into a tomb, seen straight from above: five sandstone steps as horizontal bands that get darker toward the far end, the last band a dark opening, low sandstone curb on both sides, dark brown outline, muted dusty colours, no highlights, on a plain white background" | $0.18 | REJECTED → `candidates/content_entrance_01-take1-rdpro.png`: a 13-px stack of bands, lightest at the top (reads as a stack, not a descent), stray light column, 31 % of pixels above lum 120 (checker FAIL) |
| 02 | `content_entrance_01` (installed) | authored by `scripts/content-entrance.mjs`, 20×16 on the kit palette | recessed stairwell seen from above: 3-px sandstone curbs (`#745c3a`, light top row `#896a3e`, joint line `#2c1f10`), dark far opening `#1e150a` (10 % of pixels), six treads stepping lighter toward the room with a riser row one step darker under each, threshold line | $0 | checker PASS (11 colours, mean lum 61); v1 with joint-coloured risers read as a grate → risers one tone darker than their tread; awaiting the owner's verdict on `/preview` |
| 03 | `content_chest_01` take 1 | `rd_pro__topdown` 16×12, palette swatch, kit room reference, seed 1102, `remove_bg` | "a flat top-down map symbol of a small closed treasure chest seen straight from above: a rectangular lid of aged dark wood planks, two worn dark bronze bands across it, a tiny bronze lock plate on the near edge, dark brown outline, muted dusty sandstone tomb colours, no highlights, no shading gradient, on a plain white background" | $0.18 | REJECTED → `candidates/content_chest_01-take1-rdpro.png`: 26 opaque pixels, a blob with a light spot (checker FAIL, 27 % above lum 120) — RD Pro cannot draw a 16-px object |
| 03 | `content_chest_01` (installed) | authored by `scripts/content-chest.mjs`, 16×12 on the kit palette | lid seen from above: three aged-wood planks (`#5e4128`, light edge `#7a5a38`, gaps `#4a3220`), two dark-bronze bands (`#6b5a30` / `#8a7a44` / `#4f4326`), lock plate on the near edge, outline `#2c1f10`, thin front edge + contact row | $0 | checker PASS (8 colours, mean lum 64); awaiting the owner's verdict |
| 03 | `content_chest_01` gold details | authored (owner: "add some gold details") | worn gold `#b8923c` / `#9a7830` / `#7a5c28` on the band caps, four corner studs and the lock plate (12 px, 6 % of the sprite above lum 120); the palette gained a "worn gold, details only" row | $0 | checker PASS (10 colours); awaiting verdict |
| 05 | `content_key_01` (installed) | authored by `scripts/content-key.mjs`, 10×7 on the worn-gold row (no generation: RD Pro cannot draw at 10 px, see tickets 2–3) | worn tomb key seen flat: ring bow with a hole, shaft, two teeth; body `#8e6e2c` (new fourth worn-gold tone, lum 112, so a tiny outlined sprite still reaches mean lum 60), shading `#7a5c28`, two glints `#b8923c`, outline `#2c1f10` | $0 | checker PASS (4 colours, 4 % light pixels, mean lum 60); reward lane of the chest room on `/preview`; awaiting verdict |
| 06 | `enemy_skeleton_01` (installed, take 1) | `rd_pro__default` 20×24, content palette swatch, kit room reference, seed 1103, `remove_bg`, bypass expansion | "a small skeleton warrior standing upright and facing the viewer, whole body visible from skull to feet, bone beige bones with dusty brown shading, hollow dark eye sockets, thin arms and legs, dark brown outline, muted dusty tomb colours, no highlights, no weapon, on a plain white background" | $0.18 | KEPT: readable front-facing skeleton, 13 colours, warm, mean lum 75; colours snapped to the exact palette (172 px, near-duplicates); passes `content-check --large --bone` (bone beige is the material, not a highlight — spec amended). Lesson: RD Pro **default** style at 20×24 draws figures well; top-down style at ≤ 20 px does not draw objects |
| 08 | `content_chest_open_01` (installed) | authored, same script as the closed chest (`scripts/content-chest.mjs`), 16×16 | the approved chest with its lid flipped up behind the box (underside faces up, lit), box rim of wood, interior `#1e150a` / `#352615` and empty, bands + gold caps and the lock plate on the front face | $0 | checker PASS (12 colours, mean lum 61); shown beside its base in `/art/content-chest-x6.png` and in the gallery; awaiting verdict |

## Batch 9 — Gate kit (removed 2026-10-13: every gate and doorway asset was dropped for a fresh start; history in git)

## Batch 10 — Marker kit (`art/CONTENT-KIT.md` §6 `ui_marker_*`; tickets `marker-kit-01…`)

| ticket | asset | style / size | design | cost | verdict |
|---|---|---|---|---|---|
| 01 | `ui_marker_oneway_01` (installed) | authored by `scripts/marker-kit.mjs`, 10×9 (arrow pointing east; the renderer rotates it in 90° steps) | dusty-beige arrow (`#7e6e50` body, lit tip `#8c7a5c`, shaded lower edge `#5f4828`, outline `#2c1f10`) replacing the code-drawn yellow/black triangle; first cut used bone beige and tripped the highlight cap (33 % > lum 120) → body pulled to lum 111 | $0 | checker PASS; on the corridor centre (below the key label when the door has one); awaiting the owner's verdict |

## Batch 11 — Fog of war (`art/FOG-OF-WAR.md`; tickets `fog-of-war-*`)

| ticket | asset | style / size | design | cost | verdict |
|---|---|---|---|---|---|
| 02 | ~~`fog_mist_01…03`~~ (retired 2026-09-29 with `scripts/fog-kit.mjs`: the mist is now drawn by `client/src/game/fogMist.ts` from noise, no textures; was: `art/gen/` authored 128 / 192 / 96 px, `client/public/fog/` ×2) | authored by `scripts/fog-kit.mjs`: periodic value noise (two soft octaves, tileable by construction) quantised to two of five close charcoal / dusty-brown tones per layer with hard alpha; first cut (64 px, five tones, a fine octave) read as a hard blotch pattern with a visible 128-px repeat → larger tiles of three unrelated sizes, no fine grain, smaller tone steps | back 85 % dense, middle 53 % with holes, front 10 % sparse lighter tops; rendered as masked `TilingSprite` layers drifting at 0.5× / 1× / 1.7× `FOG.cloudSpeed` with a slow vertical roll and a subtle alpha swell | $0 | palette / warm / saturation PASS; the mean-lum rule (a content-sprite rule) does not apply to fog, which is meant to be dark; awaiting the owner's verdict on motion + look |


## Batch 11 — Boss sprites (ticket `boss-teleport-05`)

| # | Sprite | Recipe | Prompt | Cost | Result |
|---|---|---|---|---|---|
| 1 | `boss_warden_01` (installed, take 1) — Tumeken's Warden, the ToA boss (owner: "the wardens, only one will suffice") | `rd_pro__default` 40×48, content palette + worn gold `#8e6e2c`, red `#a53f2a`, ember, bone (swatch), seed 5401, `remove_bg`, bypass expansion, no reference image; OSRS Wiki render studied for the design | "Tumeken's Warden, a towering ancient stone automaton guardian standing upright and facing the viewer, whole body visible from head to feet, broad shoulders, dark weathered brown-grey stone body in cracked blocks, a tall striped pharaoh nemes headdress in worn gold and dark stripes, one glowing red eye, a cracked red glowing core in the middle of its chest, heavy stone fists hanging at its sides, thick stone legs, muted dusty tomb colours, dark brown outline, no highlights, on a plain white background" | $0.18 | KEPT: reads as the Warden (nemes, red eye, red core). Raw take failed content-check (20 % above lum 120, 17 colours, sat 0.74) → colours snapped to the palette, bone `#8c7a5c`→`#7a6a4e`, gold `#b7923c`→`#8e6e2c`, red → `#9e4632`; fists/feet touched the canvas edges → padded and the outline closed over the cuts (42×50 → 84×100 on screen). Passes `content-check --large`. Lesson: ask for "a small margin around the figure" next time |
| 1a | `boss_warden_01_idle_f01…f12` + crumble pieces (owner: idle + "when it dies it crumbles") | authored from take 1 by `scripts/warden-kit.mjs`, no generation | — | $0 | idle breath (1-px settle, eye/core pulse); crumble = 111 blocks of the sprite dropped by the renderer |

## Batch 12 — Item icons (ticket `item-icons-01`, skill `.claude/skills/sprites`)

Hybrid route (owner 2026-10-03): authored grids for geometric items, Retro Diffusion for organic ones; icons 24×24 authored
(→ 48 px), `_m` 20 and `_s` 16 derived by `scripts/sprite-scale.mjs` (majority colour, keeps transparency); checked with
`content-check --icon` (highlight share ≤ 60 %, every other rule as the kit).

| # | Sprite | Recipe | Prompt | Cost | Result |
|---|---|---|---|---|---|
| 1 | `ui_item_oracle_eye_01` (+ `_m`, `_s`) — Oracle Eye, the PROTOTYPE of the generated route | `rd_pro__default` 24×24, `input_palette` = `art/gen/kit_swatch.png` (`scripts/kit-swatch.mjs`), seed 5403, `remove_bg`, bypass expansion, no reference; then `sprite-snap --canvas 24 --max-colours 12`, `sprite-scale` 20 / 16 | take 1 (seed 5402, "almond-shaped eye carved from dark weathered tomb stone … round iris of pale sandstone with a dark slit pupil") came out as a round stone disc — rejected. Take 2: "a wide almond-shaped stone eye amulet, pointed at both left and right corners, with a thin worn-gold rim, large round iris of pale sandstone filling most of the eye, a tall dark vertical slit pupil in the middle, one small light glint in the upper-left of the iris, dark weathered brown stone eyelids, dark brown outline, a small margin around the object, on a plain white background" | USD 0.36 (2 takes) | KEPT take 2: reads as a slit eye at 48, 40 and 32 px. Raw take: 16 colours, 57 % highlights → snapped to 12 kit colours (`--icon` allows the highlight share: an icon sits in the dark slot and must read small). Lesson: the free `k_centroid_downscale` edit tool flattens transparency to black — derive sizes locally with `sprite-scale`. Owner: "looks a bit weird in the modal" — at the modal's 5× the take's uneven outline, lopsided lens and clipped iris showed. REDRAWN as an authored grid in `scripts/icon-kit.mjs`, first as a symmetric vesica (generic oval — fails §4B), then under the refined skill (2026-10-03, no new generation): TILTED almond, rounder inner corner low-left, swept pointed outer corner high-right with a 2-px tail; thick stone upper lid lit top-left (`#896a3e`) and dark on the right, cast-shadow row under it, thin lower lid; gold iris partly under the lid, rim on the shadow side only, 2×10 slit pupil, 3-px glint upper-left; one sclera tone. Self-critique: reads well — eye at one second at 24/20/16, iris + slit focal; weakest — glint and lower lid vanish at 16 px; show-worthy — deliberate at 10×, clear hierarchy, real light direction. Captures `/art/icon-oracle-eye-hotbar.png`, `-modal.png`, `-hotbar-phone.png`; awaiting the owner |
| 2 | `ui_item_smoke_bomb_01` (+ `_m`, `_s`) — Smoke Bomb | authored, `scripts/icon-kit.mjs` (`smokeBomb`), no generation | — | 0 USD | PASS 1 rejected with the row (owner: "they all look alike"). PASS 2 (skill §4J–4O): dark iron sphere low-left — the DARKEST body in the row — one hard pale specular; a cloud of four round pale puffs rising above it is the top half of the silhouette; muted-red ember with a gold spark at the fuse tip. Critique — reads well: ball + smoke at one second; weakest: fuse is 2 px and dark; stands out: darkest mass + brightest cloud, the only icon with a billowing top; show-worthy: strong value contrast at 48 and 120 px |
| 3 | `ui_item_lockpick_set_01` (+ `_m`, `_s`) — Lockpick Set | authored (`lockpickSet`) | — | 0 USD | PASS 1 (brown padlock) rejected with the row. PASS 2: PALE iron padlock — the brightest planes in the row, hard metal lane — 2-px shackle with the right leg lifted, deep keyhole anchor, a GOLD 2-px pick with a small grip entering the slot from the lower-left (accent). Critique — reads well: padlock category instantly; weakest: pick grip small at 16 px; stands out: lightest body + gold diagonal + the only framed/rectangular silhouette; show-worthy: crisp planes, clear anchor |
| 4 | `ui_item_sealed_pouch_01` (+ `_m`, `_s`) — Sealed Pouch | authored (`sealedPouch`) | — | 0 USD | PASS 1 rejected with the row. PASS 2: tall soft sack, cloth lane (curved fold shadows, no specular), neck tied with a GREEN cord whose ends hang (accent 1, kit olive), 3-px muted-red wax seal with a gold stamp (focal accent 2). Critique — reads well: sack + seal; weakest: seal rim merges with the fold at 16 px; stands out: the only green and the only soft-folded surface; show-worthy: two accents that both say "sealed" |
| 5 | `ui_item_skeleton_key_01` (+ `_m`, `_s`) — Skeleton Key | authored (`skeletonKey`) | — | 0 USD | PASS 1 rejected with the row. PASS 2: BIG bright bone skull as the bow (lightest warm mass), 3×3 deep sockets, dark iron shaft with a lit left edge, two chunky bits. Critique — reads well: skull + teeth; weakest: jaw shade flat; stands out: bone-over-iron contrast, the only vertical narrow silhouette; show-worthy: skull reads even at 16 px. Owner 2026-10-03: "the key part gold, not the skeleton part" → shaft and bits redrawn in gold (5-px shaft so lit / mid / dark survive the outline, 3-row bits); the bone skull stays. Row approved ("this looks much better") |
| 6 | `ui_item_tracking_rune_01` (+ `_m`, `_s`) — Tracking Rune | authored (`trackingRune`) | — | 0 USD | PASS 1 (rectangular tablet) rejected with the row — same framed class as the padlock. PASS 2: TILTED irregular pebble (sheared ellipse, no straight edge), lit upper-left face, two chips, bold 2-px cold-blue rune (stem, two arms, base bar) with pale glow tips — ~8 % accent. Critique — reads well: rune stone at one second; weakest: rune mark is generic; stands out: the only cold colour and the only tilted pose; show-worthy: stone + magic lanes in one glance |
| 1b | `ui_item_oracle_eye_01` — in the row | unchanged (approved) | — | 0 USD | kept as the row's horizontal almond with the gold iris; its value sits between the pale padlock and the dark bomb |

| 7 | `ui_item_shield_01` (+ `_m`, `_s`) — Shield | authored, `scripts/icon-kit.mjs` (`shield`) | — | 0 USD | heater shape (flat top, pointed bottom — the row's pointed class), 1-px iron rim lit top-left, dark wood face with a lit quarter and one central plank seam, gold boss with a dark ring + specular (focal). Critique — reads well: shield at one second; weakest: wood grain reads as one flat plane at 16 px; stands out: the only pointed-bottom silhouette and the only wood lane; show-worthy: boss focal, rim gives volume |
| 8 | `ui_item_mirror_charm_01` (+ `_m`, `_s`) — Mirror Charm | authored (`mirrorCharm`) | — | 0 USD | round gold frame lit upper-left, pale glass with three diagonal reflection streaks (glass lane, focal), short gold handle with a loop (dangling class). Critique — reads well: hand mirror instantly; weakest: loop merges with the handle at 16 px; stands out: brightest body in the batch, the only glass surface; show-worthy: frame / glass / handle hierarchy is clean at 120 px |
| 9 | `ui_item_portal_anchor_01` (+ `_m`, `_s`) — Portal Anchor | authored (`portalAnchor`) | — | 0 USD | ship's anchor — 4-px shank, 3-row stock, 3-px curved arms with barbed flukes (hooked class), rope wraps, a solid cold-blue glowing ring with a pale core (focal accent). First drafts: arms fragmented, then too dark for the mean-lum rule → thickened and lit on the left. Critique — reads well: anchor in one second; weakest: flukes small at 16 px; stands out: the only hooked silhouette, iron + blue glow; show-worthy: reads at all three sizes |
| 10 | `ui_item_recall_stone_01` (+ `_m`, `_s`) — Recall Stone | authored (`recallStone`) | — | 0 USD | flat polished disc seen at an angle (dark thickness edge, top face with a soft highlight), 2-px olive-green return spiral with an arrowhead at the outer end (focal accent). Critique — reads well: stone with a swirl; weakest: the spiral's meaning ("back") is subtle; stands out: the only flat-disc class and the only green on this row; show-worthy: polished-stone lane distinct from the rune pebble and the shield wood |
| 11 | `ui_item_random_teleport_01` (+ `_m`, `_s`) — Random Teleport | authored (`randomTeleport`) | — | 0 USD | unrolled parchment scroll — pale fibrous sheet with three faint lines, two dark wooden rods with rolled ends top and bottom (silhouette), a red ribbon hanging from the top rod (accent). Critique — reads well: scroll at one second; weakest: ribbon is 2 px; stands out: the only parchment lane and the only rectangular-with-rolls class; show-worthy: bright flat sheet vs dark rods, clear hierarchy |
| 12 | `ui_item_swap_stone_01` (+ `_m`, `_s`) — Swap Stone | authored (`swapStone`) | — | 0 USD | big faceted gem — bright upper-left facet, blue upper-right / middle, mid and dark lower facets, one specular — with ONE gold double-headed arrow across the middle (focal: swap). First design had two gold arrows circling a small gem: the arrows dissolved into fragments → one straight arrow; blue trimmed to ≤ 25 % and lower facets lightened for the mean-lum rule. Critique — reads well: gem + ⇄; weakest: blue reads only on half the gem; stands out: the only diamond silhouette and the only gem lane; show-worthy: legendary gold-on-blue, arrow survives 16 px |

Batch 2 captures: `/art/icons-batch2-hotbar.png` (the row, `/preview?scene=hotbar&items=…` — new dev parameter), `/art/icons-batch2-modal.png` (Portal Anchor), `/art/icons-batch2-hotbar-phone.png`. Row plan: shield pointed/wood/gold boss · mirror dangling/glass/bright · anchor hooked/iron/blue ring · recall disc/stone/green spiral · scroll rolls/parchment/red ribbon · swap diamond/gem/gold arrow.

Batch 1 captures (pass 2): `/art/icons-batch1-hotbar.png` (the row), `/art/icons-batch1-modal.png` (Smoke Bomb), `/art/icons-batch1-hotbar-phone.png`. Row plan: lockpick framed/bright/gold · bomb sphere+cloud/dark/red · pouch sack/mid/green+red · eye almond/mid/gold · key vertical/bone+iron · rune tilted pebble/stone/blue.

### Batch 12 pass 3 — re-materialised under skill v4 (§4P–4S), 2026-10-03

Owner: "the items all look too brown / alike due to being tied to the first board's design … each item needs its own identity but still follow the 2D style". Root cause was in the tooling as much as the drawings: `content-check --icon` only knew the 29 board browns (warm-only, accent ≤ 25 %), so a steel padlock had to be sandstone. Fix: the ITEM palette (`ITEM_ROWS` in `scripts/kit-palette.mjs`, `CONTENT-KIT.md` §3d) and an `--icon` mode checked against it; every icon keeps its approved silhouette and focal feature and is recoloured from what it is made of. All 36 files pass; 0 USD. Row preview: `node scripts/icon-row.mjs` (8× on the slot colour).

| # | icon | was (board bleed) | now (item material) | critique |
|---|---|---|---|---|
| 1 | Oracle Eye | stone + gold | unchanged — approved; stone lids are its material | the row's one warm-gold item |
| 2 | Lockpick Set | sandstone-beige padlock | polished STEEL padlock (white specular), brass pick | reads well: hard planes; weakest: lifted shackle leg; stands out: brightest cool metal; show-worthy: steel vs the ivory key is now obvious |
| 3 | Smoke Bomb | brown sphere, beige smoke | dark IRON sphere, pale grey smoke, red ember | the darkest body; smoke finally reads as smoke, not sand |
| 4 | Sealed Pouch | brown sack | deep GREEN cloth, brass cord, red wax + brass stamp | the row's only green body; wax is the focal red |
| 5 | Skeleton Key | dusty-beige skull | IVORY skull, gold shaft (owner's rule kept) | pale + gold; bone now reads as bone |
| 6 | Tracking Rune | brown pebble | rough grey stone, blue rune with pale glow tips | grey + blue; no sandstone left |
| 7 | Shield | brown wood, beige rim | wood face kept (it is wood), STEEL rim, brass boss | wood is the one intentional warm body of batch 2 |
| 8 | Mirror Charm | beige "glass" | brass frame, pale BLUE glass, white streak | glass finally reads as glass |
| 9 | Portal Anchor | brown iron | STEEL anchor, brown rope, blue ring with pale core | cool mid; rope is the only warm note |
| 10 | Recall Stone | beige disc | polished grey slate, GREEN spiral | grey + green; the spiral shades on the shadow side |
| 11 | Random Teleport | beige sheet, red ribbon | pale PARCHMENT, wood rods, PURPLE sigil (ribbon dropped: one focal accent) | pale + purple; the only purple in the row |
| 12 | Swap Stone | mostly brown facets (blue ≤ 25 % rule) | fully BLUE gem, white specular, gold arrow | blue + gold; legendary read restored |

Row colour distribution (§4R): warm bodies 3 (eye, shield wood, parchment pale), cool metals 3 (padlock, anchor, iron bomb), grey stone 2 (rune, slate), glass / gem 2, green 1, ivory 1. Captures: `/art/icons-pass3-hotbar.png` (owner's live bag, desktop), `/art/icons-pass3-hotbar-phone.png`, `/art/icons-pass3-modal.png` (Tracking Rune at 120 px), `/art/icons-pass3-batch2-hotbar.png` + `-phone.png` (`/preview?scene=hotbar&items=…`).

### Batch 12 — batch 3: locators + scouting (authored, 0 USD), 2026-10-03

Row plan against the approved 12 (skill §4J–4S): pendant vertical-pointed / iron + red glow · solid circle / brass + white dial + red-steel needle · open rings / worn brass + steel alidade + white star · sphere on cradle / purple glass · squat bottle + diagonal quill / glass + ink + white feather · horizontal torn sheet / parchment + ink-blue sea + red X · staggered prints / slate + glowing green. Materials from the object; no board browns except the ink bottle's cork. All 21 files pass `content-check --icon`. Row preview `scripts/icon-row.mjs`.

| # | icon | design | critique |
|---|---|---|---|
| 13 | `ui_item_boss_locator_01` — Boss Locator | dowsing pendant: 3-px steel chain, brass collar lit left, dark iron cone, red glowing point with glow bleeding onto the iron. First pass: cone too narrow, chain 1 px, tip 2 px → widened; 13 colours → dropped the dark brass | reads well: pendant pointing down; weakest: chain is short; stands out: the only inverted-teardrop and the only red-glow-on-iron; show-worthy: dark body + bright point survives 16 px |
| 14 | `ui_item_dungeon_compass_01` — Dungeon Compass | brass pocket compass with crown, white dial, four steel ticks, diagonal needle red NE / steel SW, brass pin | reads well: a compass at one second; weakest: ticks vanish at 16 px; stands out: the brightest dial in the bag; show-worthy: white + brass + one red needle |
| 15 | `ui_item_ancient_compass_01` — Ancient Compass | worn brass astrolabe: thick outer ring with a hanging loop and a chip, tilted inner plate seen edge-on with a dark engraved slot, diagonal steel alidade, white star at the pivot. First pass: 2-px rings were eaten by the outline (mean lum 47) → 3–4 px ring, plate solid | reads well: open ring instrument, clearly not the compass; weakest: the plate reads as a bar at 16 px; stands out: the only see-through silhouette; show-worthy: brass + steel + white star hierarchy |
| 16 | `ui_item_clairvoyance_01` — Clairvoyance | crystal ball: purple glass sphere, lit upper-left, pale swirl, white glint, dark iron three-claw cradle | reads well: orb on a stand; weakest: swirl is faint; stands out: the only purple body; show-worthy: glass lane with a real glint |
| 17 | `ui_item_cartographers_ink_01` — Cartographer's Ink | squat glass bottle of dark ink with a blue sheen and a glass highlight, cork, a 3–4 px white quill standing in it rising to the top-right, brass nib. First pass: 1-px quill, mean lum 59 → widened feather | reads well: ink + quill; weakest: the cork is small; stands out: darkest body with the brightest diagonal; show-worthy: two materials, one gesture |
| 18 | `ui_item_treasure_map_01` — Treasure Map | parchment sheet, torn right edge, curled corner, ink-blue sea along the left with a shoreline, dotted route to a red X, a hill mark. First pass: 72 % highlight pixels → the sea wash | reads well: map with X; weakest: route dots are single pixels; stands out: horizontal sheet without rods, sea blue vs the scroll's purple sigil; show-worthy: parchment + blue + red X hierarchy |
| 19 | `ui_item_footprints_01` — Footprints | two staggered boot prints (sole + heel) glowing green on a dark slate flagstone with clipped corners. First pass: a round patch with two blobs read as a green globe → flagstone + boot shapes | reads well: prints on stone; weakest: boot shape softens at 16 px; stands out: dark body with green glow, the only "mark on ground" icon; show-worthy: reads at 48 px without the name |

Captures: `/art/icons-batch3-hotbar.png` (`/preview?scene=hotbar&items=…`), `/art/icons-batch3-modal.png` (Treasure Map), `/art/icons-batch3-hotbar-phone.png`.

### Batch 12 — batch 4: sabotage + reward items (authored, 0 USD), 2026-10-03

Row plan against the approved 19 (skill §4J–4S): hand with fingers / dark leather glove + gold coin · squat iron weight + ring / purple glyph · triangular hooded drape / indigo cloth + silver clasp · tilted gold disc / green clover · cupped pale hands / three gems · open burlap sack / rope + ivory bone. All 18 files pass `content-check --icon`.

| # | icon | design | critique |
|---|---|---|---|
| 20 | `ui_item_thiefs_hand_01` — Thief's Hand | dark leather glove reaching up: palm, four 3-px fingers with real gaps (the outline draws each), thumb on the right, a gold coin held at the fingertips. Pass 1: thread-thin fingers and a blob → chunky fingers; pass 2: gaps made transparent so fingers separate | reads well: a hand grabbing a coin; weakest: the thumb is a nub; stands out: the only fingers in the bag, dark glove vs the pale Greedy Hands; show-worthy: coin + glove hierarchy |
| 21 | `ui_item_curse_of_burden_01` — Curse of Burden | heavy dark iron trapezoid weight, bright top edge, steel carrying ring, a purple glowing glyph with a bright core bar | reads well: a weight; weakest: the ring is small; stands out: the only trapezoid, purple-on-iron; show-worthy: dark body with one glowing mark |
| 22 | `ui_item_cloak_01` — Cloak of Invisibility | hooded indigo cloak draped on nothing, dark hollow in the hood, left half lit with fold lines and a sheen, right half in deep shadow, ragged hem, silver clasp. Pass 1 mean lum 56 → the lit half | reads well: hooded cloak; weakest: the hem notches soften at 16 px; stands out: the darkest blue body, triangular; show-worthy: cloth folds read as cloth |
| 23 | `ui_item_lucky_coin_01` — Lucky Coin | gold coin tilted toward the viewer: raised rim with a rim light, recessed face, thick dark edge below, a four-leaf clover embossed in green. Pass 1 was a flat oval → rim + edge + bigger clover | reads well: coin with clover; weakest: the clover's seams are 1 px; stands out: the only gold body (brass elsewhere is a frame); show-worthy: gold + green at one second |
| 24 | `ui_item_greedy_hands_01` — Greedy Hands | two cupped pale hands forming a bowl, fingers rising at the sides, dark cuffs, three gems heaped (red, blue, green). 13 colours → one shade per gem | reads well: hands full of loot; weakest: fingers merge at 16 px; stands out: pale skin + three accents, bowl silhouette; show-worthy: "greedy" without a label |
| 25 | `ui_item_scavenger_bag_01` — Scavenger Bag | open burlap sack, wide at the bottom, dark open mouth with pleats, rope tie with a hanging end, stitched patch, a 3-px ivory bone leaning out of the top. Pass 1 bone read as a stem → bigger bone, darker mouth | reads well: an open sack with a bone; weakest: body is still rounded; stands out: open vs the sealed pouch, burlap vs green cloth; show-worthy: focal bone reads at 48 px |

Captures: `/art/icons-batch4-hotbar.png`, `/art/icons-batch4-modal.png`, `/art/icons-batch4-hotbar-phone.png`.

### Batch 12 — batch 5 (last): key family + contracts and mimics (authored, 0 USD), 2026-10-03

Row plan against the approved 25 (skill §4J–4S): keys = the bronze key's exact pixels recoloured per metal (one family, one shape) · vertical torn sheet / parchment + ink + blood · diagonal lens / brass + green glass + wood · hook + feathers / steel + red + white + gold · box with lid ajar / dark wood + iron + ivory teeth + red eye. All 18 new files pass `content-check --icon`. With this batch every registry item (32) has its own icon; the stand-in only shows for ids not in the registry.

| # | icon | design | critique |
|---|---|---|---|
| 26 | `ui_item_key_iron_01` (+ `_m`, `_s`) — Iron Key | the bronze key (`scripts/hotbar-kit.mjs`) recoloured into the worn-iron row; at 16 px the darkest tone lifts to the mid tone (outline share) | reads well: the same key, darker metal; weakest: two tones at 16 px; stands out: metal lane = door metal; show-worthy: family read is immediate |
| 27 | `ui_item_key_steel_01` (+ `_m`, `_s`) — Steel Key | the bronze key recoloured into the polished-steel row | reads well: the bright key; weakest: steel vs iron at 16 px is value only; stands out: brightest metal of the three; show-worthy: bronze / iron / steel ladder reads as one family |
| 28 | `ui_item_blood_contract_01` — Blood Contract | vertical parchment, dog-eared corner, torn bottom, three ink lines, a red blood signature stroke with a drip running off the torn edge and a splatter dot | reads well: a signed page, blood; weakest: the signature is abstract; stands out: the only portrait sheet; show-worthy: parchment + ink + one red gesture |
| 29 | `ui_item_mimic_detector_01` — Mimic Detector | magnifying lens held diagonally: brass rim with rim light, green glass with a white glint, an ivory fang seen through the glass, dark wood handle lower-left, brass collar | reads well: a lens; the fang says "mimic"; weakest: fang is 9 px; stands out: diagonal lens vs the mirror's vertical handle, green glass vs blue; show-worthy: three materials, one focal |
| 30 | `ui_item_mimic_lure_01` — Mimic Lure | fishing lure on a steel line: gold bead, red-left / white-right feather body with barb lines, steel hook curving right to a barb | reads well: a lure; weakest: smallest icon of the bag (96 px); stands out: the only hook-and-feathers silhouette; show-worthy: red / white / steel / gold in 96 px |
| 31 | `ui_item_bait_chest_01` — Bait Chest | small dark wooden chest with iron bands, lid raised a crack, two rows of ivory teeth in the dark gap, a red eye, iron lock plate | reads well: a mimic chest; weakest: the lid's curve is subtle; stands out: the only box, dark wood + iron (not the board chest's bronze bands); show-worthy: teeth in the gap read at 48 px |

Captures: `/art/icons-batch5-hotbar.png`, `/art/icons-batch5-modal.png`, `/art/icons-batch5-hotbar-phone.png`.

**Portal Anchor ring recoloured (owner 2026-10-03: "make the gem for portal anchor the colour of the portal that is used"):** the ring now uses the portal's own spiral tones from `art/PORTAL.md` (`#652c8c` shade, `#8c3fa3` body, `#b862b8` lit, `#e7b3e2` core) — added as the `portal` row of the item palette (`CONTENT-KIT.md` §3d) so anything tied to the portal can use them. All three sizes pass; captures `/art/icons-batch2-hotbar.png`, `/art/icons-batch2-modal.png` refreshed.

### Batch 12 pass 4 — function must read (owner's 15-item review, 2026-10-03; authored, 0 USD)

Owner's verdict on the full set: the objects read, the FUNCTIONS often did not. Each icon below keeps its material lane and silhouette class where they worked and adds the cue the owner asked for. All 48 files pass `content-check --icon`.

| # | icon | owner's note | change | critique |
|---|---|---|---|---|
| 13 | Boss Locator | "find a boss" unclear | dark iron TARGET ring with red N/S/W/E ticks and steel diagonal ticks, an ivory SKULL dead centre with red pin-points in its sockets | reads well: target + skull = find the boss; weakest: ticks are 2 px; stands out: the only ring-with-skull; show-worthy: dark ring, pale skull, red points |
| 21 | Curse of Burden | too abstract | BALL AND CHAIN: dark iron ball with purple glowing cracks and a curse glyph, steel chain up to an open manacle | reads well: a chained burden; weakest: the manacle is small; stands out: the only chain; show-worthy: iron + purple cracks |
| 20 | Thief's Hand | theft not visible | the glove closes round a BIG gold coin filling the palm, four fingers curl over its top, thumb hooks under | reads well: a hand holding gold; weakest: thumb is a block; stands out: dark glove on bright gold; show-worthy: loot is the focal mass |
| 24 | Greedy Hands | claw-like | two pale hands reach in from left and right, three fingers each with transparent gaps, closing on a big RED gem over gold coins | reads well: two hands grabbing treasure; weakest: fingers merge at 16 px; stands out: horizontal reach vs the thief's vertical grip; show-worthy: gem between the hands |
| 17 | Cartographer's Ink | weak bottle + quill read | tall bottle with shoulder, narrow neck and cork; a broad leaf-shaped WHITE plume leaning away, nib in the mouth | reads well: ink + quill at one second; weakest: plume tip clips the corner; stands out: biggest white shape; show-worthy: two clear shapes |
| 11 | Random Teleport | reads as parchment | a VORTEX in the portal's magenta — two spiral arms, pale core — with two gold displacement arrows curling out | reads well: a portal swirl; weakest: arrows are small; stands out: the only spiral; show-worthy: portal colours tie it to the portal rooms |
| 8 | Mirror Charm | reads as a magnifying glass | OVAL hand mirror, scalloped gold frame, hanging loop, broad diagonal white reflection band + star glint, short handle | reads well: a hand mirror; weakest: scallops soften at 16 px; stands out: oval + ornate rim; show-worthy: the reflection band |
| 30 | Mimic Lure | bait not explicit | steel HOOK on a line with a big faceted GOLD gem dangling from it, white sparkles, one red glint | reads well: shiny bait on a hook; weakest: hook is thin; stands out: the only dangling gem; show-worthy: sparkle = "bite me" |
| 10 | Recall Stone | "recall" generic | the slate disc with a glowing GREEN U-turn RETURN arrow — up the right, across the top, down into a solid arrowhead | reads well: return; weakest: arrow is chunky; stands out: the only arrow glyph in green; show-worthy: reads without the name |
| 6 | Tracking Rune | just a blue rune | BLUE arrow up-right with a big chevron head and two glowing trail dots behind it | reads well: following a trail; weakest: trail is two dots; stands out: directional, vs the recall's return; show-worthy: arrow + trail hierarchy |
| 14 | Dungeon Compass | too close to Ancient | practical STEEL field compass: dark steel case, flat crown, white dial, bold ticks, thick red / steel needle | reads well: a working compass; weakest: dial shadow is faint; stands out: steel vs the ancient's brass; show-worthy: utilitarian read |
| 15 | Ancient Compass | should be ornate | four RED gems set in the brass ring, gold filigree dots, PURPLE glowing star at the pivot | reads well: a precious instrument; weakest: gems are 2 px; stands out: brass + gems + purple; show-worthy: mystical vs practical pair |
| 1 | Oracle Eye | needs personality | PURPLE iris lit upper-left, a pale GLOWING slit pupil with a dark edge, white glint, purple glow leaking onto the sclera | reads well: an oracle's eye, not an eye; weakest: glow pixels are 2; stands out: the only glowing pupil; show-worthy: strange at 48 px |
| 25 | Scavenger Bag | generic bag | leather STRAP with a brass buckle across the sack, stitched patch, and three things poking out: ivory bone, brass goblet, red rag | reads well: a loot sack; weakest: busy at 16 px; stands out: things sticking out; show-worthy: "scavenged" without a label |
| 28 | Blood Contract | push the blood | big RED wax SEAL, a three-finger blood SMEAR across the lower half, two drips off the torn edge, splatter | reads well: a bloody page; weakest: text lines are thin; stands out: the most red in the bag; show-worthy: ominous at one second |
| 7 | Shield | stock shield | dark wood PLANKS with grain, STEEL rim with four rivets, a GOLD ᚱ rune emblem (the R of RuneCrawl) | reads well: a RuneCrawl shield; weakest: rune leg is thin; stands out: the only rune emblem; show-worthy: three materials, one mark |

Captures: `/art/icons-pass4-hotbar-a.png`, `/art/icons-pass4-hotbar-b.png`, `/art/icons-pass4-hotbar-phone.png`, `/art/icons-pass4-modal-locator.png`, `/art/icons-pass4-modal-hands.png`.

### Batch 12 pass 5 — Cloak of Invisibility from the owner's reference (2026-10-03; authored, 0 USD)

The owner pasted a reference modal ("this is moreso what I want the cloak to look like"): a FRONT-FACING hooded cloak, round hood with a pitch-dark hollow, gold trim along the hood's rim, down both edges of the open front and along the hem, a bell-shaped purple body. The pass-4 cloak (indigo, side-draped, silver clasp) is replaced by a hand-placed grid in `scripts/icon-kit.mjs`.

| # | icon | owner's note | change | critique |
|---|---|---|---|---|
| 22 | Cloak of Invisibility | reference image; on the first redraw: "exactly like in the image, maybe lower fidelity to fit the design" | the reference crop downscaled to the 24-px grid (`cell average → nearest item-palette colour`, cream / glow → transparent) and cleaned by hand: rounded hood peak, the ink hollow a little LEFT of centre so the hood's right side shows as purple cloth with one darker fold, a gold rim along the hollow running into a V of trim at the chest, two purple wings opening over an ink interior that widens to the hem, gold trim with a notch in each hem; 7 colours, mean lum ≈ 80 | reads well: it is the owner's picture — hood, hollow, rim, wings, hems; weakest: at 16 px the hollow and the interior merge into one dark shape; stands out because: the only purple cloth and the only gold-edged object in the bag; show-worthy because: the reference's silhouette and trim survive at 24 / 20 / 16 and the checker passes |

Captures: `/art/icons-pass5-cloak-hotbar.png`, `/art/icons-pass5-cloak-modal.png`, `/art/icons-pass5-cloak-phone.png`.

## Batch 13 — Item icons redesign to the cloak's cadence (ticket `item-icons-02-cadence-redesign`, skill §4T)

Owner brief 2026-10-03: every item a miniature illustrated OBJECT — silhouette, large forms, depth, material, one focal feature, own colour identity, full contrast range, authored detail — benchmarked against the Cloak of Invisibility. All authored (0 USD) as literal 24-row grids in `scripts/icon-kit.mjs`; `_m` / `_s` by `sprite-scale`; all files pass `content-check --icon`.

### Batch 13 — batch 1: the owner's bag + the brief's own examples (2026-10-03)

| # | icon | large forms · depth · material | focal · colour identity | critique |
|---|---|---|---|---|
| 1 | `ui_item_key_bronze_01` (+ iron / steel recolours; moved out of `hotbar-kit`) | ring bow with a bevelled inner edge, raised collar, three-plane shaft, two stepped teeth (the long one notched) · bow lit top-left turning dark inside · brass crown + pale specular | the teeth · brass / worn iron / polished steel (five-step maps incl. crown and specular) | reads well: a thick physical key; weakest: the bow's inner outline is heavy at 16 px; stands out: the only horizontal metal object; show-worthy: metal planes and teeth survive in the modal |
| 2 | `ui_item_lockpick_set_01` (was a padlock) | a leather tool ROLL (lit top, dark underside, anchor shadow, rolled end rings) with a strap + brass buckle; three steel picks standing in its pockets — hook, serrated rake, L-bent tension wrench | the three steel tips · dark leather + steel + brass | reads well: tools in a roll; weakest: the picks are 2 px of steel, slim at 16 px; stands out: vertical steel spikes over a horizontal dark mass; show-worthy: three distinct pick profiles |
| 3 | `ui_item_skeleton_key_01` | brow dome, cheeks, two deep sockets (dark upper wall, light lower-right), nasal cavity, a row of teeth; three-plane gold shaft with two stepped bits | the sockets · ivory + gold | reads well: a skull on a key; weakest: the teeth row merges at 16 px; stands out: palest object, vertical; show-worthy: the skull has structure, not a mask |
| 4 | `ui_item_smoke_bomb_01` | cast-iron sphere in four tones + double specular + ink anchor shadow, steel filler cap casting its shadow, twisted rope fuse, ember, smoke wisp | the ember + smoke · dark iron, one warm accent | reads well: a real bomb; weakest: the smoke wisp is small; stands out: the darkest body in the bag; show-worthy: the cap seated on the sphere gives it layers |
| 5 | `ui_item_sealed_pouch_01` | gathered mouth with alternating pleats, brass cord with hanging ends, swelling body lit left / shadowed right, ink anchor low-right, red wax seal with a stamped cross | the seal · deep green cloth | reads well: a cinched sack; weakest: the cord ends read as a gold stripe; stands out: the only green body; show-worthy: the pleated mouth is cloth, not a blob |
| 6 | `ui_item_tracking_rune_01` | chunky stone tablet with thickness (right + bottom faces), chipped corners, a notched edge; a carved arrow-and-chevron rune with a pale core and blue groove shadow, a trail dot | the glowing rune · grey stone + cyan | reads well: a carved stone; weakest: the tablet is still rectangular (it is a tablet); stands out: the only cyan; show-worthy: the groove shadow makes the rune carved, not painted |
| 7 | `ui_item_lucky_coin_01` (four takes — the hand-typed ovals read as a gold lemon in the slot; a 1-px rim in near-identical gold does not separate) | a RAISED RIM (brass crown → worn dark) parted from the face by a dark GROOVE all the way round, the face recessed (shadow under the top-left rim, light caught at the bottom-right), four clover leaves each with a dark groove, heart + stem, reeded edge over a dark underside | the clover inside its rim · gold | reads well: a minted coin at 2× and 5×; weakest: the oval is still squat; stands out: the brightest warm object; show-worthy: rim, groove, face and edge are four real planes |
| 8 | `ui_item_treasure_map_01` | two wooden rollers (lit top, dark underside, spiral ends) overlapping a pale fibrous sheet that shadows the lower roller; coastline + sea, dotted route, compass rose, red X | the red X · parchment + blue + red | reads well: a rolled chart; weakest: the spiral ends are 2 px; stands out: pale rectangle with rollers, the only parchment; show-worthy: sea, route and X make it a real map |

Captures: `/art/icons-b1-hotbar.png`, `/art/icons-b1-modal-key.png`, `/art/icons-b1-modal-coin.png`.

### Batch 13 — batch 2: protections + movement (2026-10-03, owner: "continue")

| # | icon | large forms · depth · material | focal · colour identity | critique |
|---|---|---|---|---|
| 9 | `ui_item_shield_01` | steel rim with width (lit top-left, dark lower-right, shoulder glints), four rivets, three oak planks with seams and grain (lit left, shadowed right), the gold ᚱ raised with a cast shadow | the emblem · steel + oak + gold | reads well: a built shield; weakest: the grain ticks vanish at 16 px; stands out: the only pointed silhouette; show-worthy: rim, planks and emblem are three layers |
| 10 | `ui_item_mirror_charm_01` | bevelled gold frame with eight beads, the glass recessed (deep blue inner edge under the frame, pale where the light falls, mid-blue elsewhere, white diagonal reflection, star glint), a three-plane handle with a ring and a knob | the reflection · gold + blue glass | reads well: a hand mirror; weakest: the beads are single pixels; stands out: the only oval-on-a-handle; show-worthy: the recessed glass has an inside |
| 11 | `ui_item_portal_anchor_01` (two takes — the first drew 1-px limbs and the outline ate them: mean lum 47) | five-step steel shank, a WOODEN stock with end caps, rope lashing, arms in three planes ending in flukes, a crown; the ring in portal magenta with a pale core and light leaking up | the glowing ring · steel + oak + magenta | reads well: an anchor; weakest: the flukes are small; stands out: hooked silhouette, the only magenta ring; show-worthy: steel, wood, rope and glow are four materials on one object |
| 12 | `ui_item_recall_stone_01` | a tilted slate disc with a lit rim, chips, and its edge showing below; the return arrow carved with a shadowed groove side and a soft halo | the glowing arrow · grey stone + green | reads well: a carved stone; weakest: the disc is the plainest form in the batch; stands out: the only green; show-worthy: groove shadow + edge give it mass |
| 13 | `ui_item_random_teleport_01` (was a bare vortex) | a vertical SCROLL: two wooden rods, a fibrous sheet with a curled corner that shadows the lower rod, the vortex sigil with two arms, a dark inner edge, a pale core, a halo and sparks | the vortex · parchment + oak + magenta | reads well: a magic scroll; weakest: the curl is 3 px; stands out: the only vertical scroll; show-worthy: object + spell in one |
| 14 | `ui_item_swap_stone_01` | table facet, crown stepping to the girdle, deep pavilion to a point, facet lines, specular; gold claws at the girdle and a cap at the tip; the double arrow struck on the crown with its shadow | the arrow · blue + gold | reads well: a cut gem in a setting; weakest: the tip cap reads as a drop at 16 px; stands out: hard faceted planes; show-worthy: the gem has a top, sides and a bottom |
| 15 | `ui_item_oracle_eye_01` (approved twice before; redone to the cadence) | a stone AMULET: upper lid lit, lower lid in shadow, a drilled cord hole; inside: ivory sclera shadowed under the lid, purple iris lit upper-left with a dark ring, glowing slit with a dark edge, glint | the glowing slit · grey stone + ivory + purple | reads well: an eye amulet; weakest: the stone almond is smooth; stands out: the only eye; show-worthy: lid thickness makes the eye sit inside the stone |

Captures: `/art/icons-b2-hotbar.png`, `/art/icons-b2-modal-shield.png`, `/art/icons-b2-modal-anchor.png`.

## Batch 14 — Retro Diffusion item prompts (skill `.claude/skills/sprite-prompt`, owner 2026-10-03)

| # | Sprite | Settings | Prompt | Cost | Result |
|---|---|---|---|---|---|
| 1 | Cloak of Invisibility, take 1 | `rd_pro__default` 64×64, seed 6101, `remove_bg`, bypass expansion, no palette, no reference | "a hooded cloak of deep violet wool hanging as if on unseen shoulders, open hood with a dark empty interior, heavy layered folds down the body, silver-grey clasp at the throat, thin pale lavender trim along the hood edge, lower hem split into three ragged tails that fade from solid violet into translucent pale blue shimmer with small light sparkles, deep shadow inside the hood and between the folds, soft highlights on the shoulders, full object visible, centered, small margin around the object, plain white background" | $0.18, balance $8.05 | For review → `art/gen/candidates/ui_item_cloak_rd-take1.png`, zoom `/art/icon-cloak-rd-take1.png`. Strong cloak: empty dark hood, clasp, lavender trim, vertical folds. Missed: no fading / shimmering hem, no split tails (the invisibility cue). Background removal left a white block (817 px) around the cloak. |
| 2 | Cloak of Invisibility, take 2 | `rd_pro__default` 48×48, seed 6102, prompt expansion ON, no `remove_bg` (white flood-filled locally), `reference_images` = `art/ref/item-cloak-owner-rd-16c.png` (the owner's own RD Pro prompt-helper cloak, native 52×59 grid recovered from the screenshot, quantised to 16 colours) | "a violet wool hooded cloak in three-quarter view, the lower hem flaring out and split into ragged tails that fade from solid violet into translucent pale blue shimmer with a few sparkles, open hood with a dark empty interior, silver clasp at the throat, thin pale lavender trim along the edges, deep shadow inside the hood and between the folds, soft highlights on the shoulders, clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, full object visible, centered, small margin around the object, plain white background" | $0.18 | For review. Bold, clean, 29 colours: big black hood, silver clasp, lavender trim, smooth bell shape. Front-facing and symmetric — the reference did not carry over its flare or pose. No fading hem. |
| 3 | Cloak of Invisibility, take 3 | same as take 2, seed 6103, NO reference | same prompt | $0.18, balance $7.69 | For review. Turned three-quarter hood, asymmetric opening, darker inner lining, 33 colours; still clean. No fading hem. Comparison (take 1 · owner's · take 2 · take 3): `/art/icon-cloak-rd-compare.png`. |
| 3 → installed | `ui_item_cloak_01` pass 6 (owner 2026-10-04: "take 3 looks the best") | take 3 white flood-filled, derived 48 → 24 (outline kept where the take's dark edge falls, colours mapped to the ITEM purples), cleaned by hand in `scripts/icon-kit.mjs`; vanishing hem added by hand (lavender flecks, gaps, faint glow) | — | free | REJECTED by the owner ("the icon looks way worse now") and reverted to pass 5. Rule since: RD sprites are never edited by hand (skill §18). |
| 4 | Cloak of Invisibility, take 4 — 64 px | same as take 3 (prompt, seed 6103, expansion on, no reference) but **64×64** | same prompt as take 3 | $0.18, balance $7.51 | For the owner's 48-vs-64 comparison (owner 2026-10-04: "everything can be a bit bigger, the board card as well"). Came back on a flat grey background (not white) — background removed by corner flood fill, nothing else touched. Captures `/art/icon-cloak-rd-48-vs-64.png` (same pixel scale) and `-same-size.png` (same screen size). |
| 3 → installed | `ui_item_cloak_01` = take 3 untouched (owner 2026-10-04: 48 px over 64) | `scripts/rd-icons.mjs`: white → transparent, every opaque pixel identical to the take | — | free | INSTALLED. Captures `/art/icon-cloak-rd-modal.png`, `/art/icon-cloak-rd-hotbar.png`. |

### Batch 15 — hotbar slot (owner 2026-10-04: "rework the toolbar, it looks out of place and too simple"; direction A = stone + iron like the item modal)

| Take | What | Settings | Prompt | Cost | Result |
|---|---|---|---|---|---|
| 1 | `ui_slot_02` — stone hotbar slot | `rd_pro__default` 46×46 (shown at exactly 2× = the 92-px HUD slot), prompt expansion ON, no reference, no `remove_bg` (it fills the canvas) | "A single square inventory slot for a dark fantasy dungeon crawler, seen straight on, perfectly symmetrical. A thick frame of carved grey-brown stone blocks with a few chipped edges and fine cracks, lit from the top-left: light upper and left edges, shaded lower and right edges. A small dark iron rivet in each of the four corners. Inside, a deep recessed well of very dark, almost flat brown stone with a soft inner shadow along its top and left side, empty, no objects, no symbols. Muted earthy colours: warm grey stone, dark iron, near-black brown well. On a plain white background." | $0.18, balance $6.79 | For review, wired in untouched as a preview (`client/public/art/ui/ui_slot_02.png`). Stone blocks, four rivets, dark well; edge to edge, so neighbours join into a stone bar. Cooler grey than the warm panels. Captures `/art/hotbar-rd-take1.png`, `/art/hotbar-rd-take1-zoom.png`. |
| 2 | `ui_slot_02` — stone hotbar slot, modal as reference (owner: "send the modal too as reference so we can guide it") | same as take 1 + `reference_images` = the item modal frame rendered at native size (`modalArt(80, 84)`, 80×84, 22-colour indexed PNG, pixel-identical) | "A single square inventory slot for a dark fantasy dungeon crawler, seen straight on, perfectly symmetrical, made from the same materials as the reference frame: a thick border of warm tan carved stone blocks with dark mortar joints and a few chipped edges, a small dark iron corner plate with a brass stud in each of the four corners, lit from the top-left. Inside, a deep recessed well of very dark, almost flat brown stone with a soft inner shadow along its top and left side, empty, no objects, no symbols, no parchment. On a plain white background." | $0.18, balance $6.61 | Not usable: RD copied the modal almost literally — parchment centre, red gem crest, iron corner plates — despite "no parchment"; the dark well is gone. Same lesson as the cloak: a reference image overrides the prompt. Comparison (take 1 · take 2, each also as a 92-px hotbar row with icons): `/art/hotbar-slot-rd-takes.png`. |
| 3–4 | `ui_bar_mid` — repeatable middle section of ONE stone bar (owner: "one toolbar with squares in it, not a lot of squares next to each other"); plan: middle section × N + left / right end caps (caps later, with the chosen section as reference) | `rd_pro__default` 46×46, `tile_x` ON, prompt expansion ON, 2 images, no reference | "A straight horizontal section of a long carved stone inventory bar for a dark fantasy dungeon crawler, seen straight on. A top rail and a bottom rail of warm grey-brown stone blocks with dark mortar joints and a few chipped edges run straight across and continue off both the left and the right edge. Between them, centred, one square recessed well of very dark, almost flat brown stone with a soft inner shadow along its top and left side, empty, no objects, no symbols. Narrow stone pillars between wells, a small dark iron rivet on the rails above and below each pillar. Lit from the top-left. No end caps, no border on the left or right edge." | $0.36, balance $6.25 | Not usable (`art/gen/candidates/ui_bar_mid_rd-take1/2.png`, capture `/art/hotbar-bar-rd-takes.png`): no background named → slate blue-grey fills the canvas around a thin bar (only the middle ~third), the well is a wide flat slit too short for a 48-px icon, no rivets, and the side margins break the tiling. Lessons: say the bar fills the whole image edge to edge, give the well's size in words, keep "plain white background" out (nothing should be background here). |
| 5–6 | `ui_bar_mid` retry — the section fills the image, well size in words, half pillars on the edges | same as 3–4 (`rd_pro__default` 46×46, `tile_x` ON, expansion ON, 2 images) | "A tile of a carved stone inventory bar that fills the entire image edge to edge, no background anywhere, seen straight on. A thick top rail and a thick bottom rail of warm grey-brown stone blocks with dark mortar joints touch the top and bottom edges of the image and run straight off the left and right edges. Half of a narrow stone pillar on the far left edge and half on the far right edge, each with a small dark iron rivet. In the centre, one large square recessed well of very dark, almost flat brown stone, taking up about two thirds of the image height and width, with a soft inner shadow along its top and left side, empty, no objects, no symbols. Lit from the top-left." | $0.36, balance $5.89 | For review (`ui_bar_mid_rd-take3/4.png`, capture `/art/hotbar-bar-rd-takes2.png`, each as a 9-section bar with icons). Both tile into ONE continuous bar. Take 3 (here 5, PICKED by the owner "i like A more" → `ui_bar_mid_01`): rough chunky blocks, chipped. Take 4 (here 6): cleaner — carved top rail, smooth pillars, a colonnade look. Neither drew rivets. Wells fit the 48-px icons. |
| 7–8 | `ui_bar_capL` / `ui_bar_capR` — end caps of the bar, picked section as reference | `rd_pro__default` 16×46 (32 px at 2×), expansion ON, `reference_images` = `ui_bar_mid_rd-take3.png` (26-colour indexed, pixel-identical), white background | "The left [right] end cap of the same carved stone inventory bar as the reference: the top and bottom stone rails turn down into a solid rounded stone end post with chipped edges, same rough warm grey-brown stone blocks, same dark mortar joints, same colours, same lighting from the top-left, the same height as the reference, open on the right [left] side where the bar continues, fills the image from top to bottom. On a plain white background." | $0.36 (2 × $0.18), balance $5.53 | Stone matches the section. LEFT: solid rounded post + a narrow dark gap on its right → reads as an extra thin slot. RIGHT: not usable — an enclosed WHITE strip inside the cap (flood fill can't reach it) + white corner specks. Capture `/art/hotbar-bar-caps-rd.png`. |
| 9–10 | caps retry — solid post, no gap, dark background, 12 px wide | `rd_pro__default` 12×46, expansion ON, reference = the section, background "plain very dark brown" | "The left [right] end cap of the same carved stone inventory bar as the reference: one solid rounded stone end post, solid stone across its entire width, no gap, no slit, no hollow, no opening, no dark well. The top and bottom stone rails curve down into it. Its right [left] edge is plain stone that joins the bar directly. Same rough warm grey-brown stone blocks, same dark mortar joints, same colours, lighting from the top-left, fills the image from top to bottom. On a plain very dark brown background." | $0.36, balance $4.99 | LEFT (`ui_bar_capL_rd-take2.png`) good — three rough blocks, rounded, joins the section seamlessly → INSTALLED as `ui_bar_capL_01`. RIGHT (`ui_bar_capR_rd-take2.png`) a smooth bevelled slab, no blocks — not matching. Capture `/art/hotbar-bar-caps-rd2.png`. |
| 11 | right cap retry — the new left cap as a second reference, "exact mirror image" | as 9–10, `reference_images` = [left cap take 2, the section] | "The right end cap of the stone inventory bar: the exact mirror image of the narrow left end cap reference, the same three stacked rough chipped warm grey-brown stone blocks with dark mortar joints and rounded outer corners, the same block shapes and texture as the bar section reference. One solid stone end post, solid stone across its entire width, no gap, no slit, no hollow, no smooth slab, no bevel. Its left edge is plain stone that joins the bar directly, its rounded side faces right. Lighting from the top-left, fills the image from top to bottom. On a plain very dark brown background." | $0.18, balance $4.81 | Good — matches the left cap → INSTALLED as `ui_bar_capR_01`. Both caps: background flood-filled, 0 opaque pixels changed. In game: `/art/hotbar-bar-caps-1920.png`, `/art/hotbar-bar-caps-1280.png`. |
| 12–13 | `ui_bar_mid` at 54×54 — bigger wells (owner: "the squares need to grow like 16px at least") | `rd_pro__default` 54×54 (108 px at 2×), `tile_x` ON, expansion ON, 2 images, `reference_images` = the installed section (`ui_bar_mid_rd-take3.png`) | "The same carved stone inventory bar section as the reference, the same rough chipped warm grey-brown stone blocks, dark mortar joints and lighting from the top-left, but with a bigger recessed well: the top and bottom stone rails and the pillars on the left and right edges stay just as thin as in the reference, and the dark, almost flat brown well in the centre takes up all the remaining space, about seventy percent of the image width and height. Fills the entire image edge to edge, no background, rails run straight off the left and right edges, empty well, no objects, no symbols." | $0.36, balance $4.45 | Not usable: the WELL DID NOT GROW — still 29×28 art px in both takes; the extra 8 px went into thicker rails (13 rows) and pillars (12–14 px). The reference pinned the well size. Capture (old 46 · take 1 · take 2 at 5×): `/art/hotbar-bar54-rd-takes.png`. |
| 14–15 | `ui_bar_mid` at 54×54 — retry WITHOUT reference, thin rails + "very large well" | `rd_pro__default` 54×54, `tile_x` ON, expansion ON, 2 images, no reference | "A tile of a carved stone inventory bar that fills the entire image edge to edge, no background anywhere, seen straight on. A thin top rail and a thin bottom rail of rough chipped warm grey-brown stone blocks with dark mortar joints touch the top and bottom edges of the image and run straight off the left and right edges. Half of a thin stone pillar on the far left edge and half on the far right edge. In the centre, one very large square recessed well of very dark, almost flat brown stone that takes up most of the tile, about seventy percent of the image height and width, with a soft inner shadow along its top and left side, empty, no objects, no symbols. The stone frame around the well is thin. Lit from the top-left." | $0.36, balance $4.09 | Wells grew: dark floor 34×33 art px (68×66 on screen, was 58×56) inside a recess with a bevelled lip, outline to outline ~40×38 (80×76). BUT the stone changed: smooth dressed slabs instead of the rough chunky blocks of the installed section, caps and card frames. Take 14: plain slabs. Take 15: slabs with square corner bosses on the rails. Capture `/art/hotbar-bar54-rd-takes2.png`. NOT used — owner 2026-10-04: "i like A tbh" → the installed 46-px take A stays (wells 58 px). |
| 16 | left cap retry — mirror of the installed right cap (owner: "the top left corner of the bottom cards is still wrong": the old left cap had a short top block, one long middle block and a square top corner, the right cap three equal blocks with round corners) | `rd_pro__default` 12×46, expansion ON, `reference_images` = [right cap take 3, the section], dark background | "The left end cap of the stone inventory bar: the exact mirror image of the right end cap reference, the same three equal stacked rough chipped warm grey-brown stone blocks with dark mortar joints, the top and bottom blocks with big rounded outer corners on the left side. One solid stone end post, solid stone across its entire width, no gap, no slit, no hollow. Its right edge is plain stone that joins the bar directly, its rounded side faces left. Lighting from the top-left, fills the image from top to bottom. On a plain very dark brown background." | $0.18, balance $3.91 | Good — three equal blocks, rounded outer corners, mirrors the right cap → INSTALLED as `ui_bar_capL_01` (replaces left take 2; background flood fill only, 0 opaque pixels changed). Capture `/art/stone-3x-capL3-1280.png`. |

## Batch 16 — RD redo of every icon except the cloak (ticket `item-icons-02-cadence-redesign`, owner 2026-10-09)

Settings for every row (sprite-prompt skill §17, the cloak take 3 settings): `rd_pro__default` 48×48, prompt expansion ON, no reference, no `remove_bg` (white flood-filled locally), installed untouched via `scripts/rd-icons.mjs`; shown at 72 px in the hotbar. Every prompt ends with the detail cap + framing: "clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, full object visible, centered, small margin around the object, plain white background". The three keys share one seed so the shape has a chance to stay one family.

### Batch 16 — batch 1 v2: the owner's brief (2026-10-09; INSTALLED: bronze key t1, lockpick set t1, sealed pouch t1, tracking rune t1, smoke bomb t5 — `/art/icons-b16-hotbar-zoom.png`, `/art/icons-b16-modal-1280.png`; bone key t3 INSTALLED 2026-10-11 as `ui_item_key_bone_01` (crypt-01); iron + steel next)

Owner brief 2026-10-09 (global art direction: cloak-level detail, isolated item, no text / hands / scenery, no brown tint, not tied to a board). Replaces the v1 rows (Skeleton Key dropped, Bone Key added for `item-13`). RD has no negative prompt: the "avoid" column is the review checklist, and the prompts phrase things positively. Background: "plain white background" in the prompt + local flood fill (skill §17; `remove_bg` left a white block before). Keys: bronze first; after the owner picks it, iron and steel are generated with the picked bronze as `reference_images` + the same seed to keep the silhouette.

| # | Item | Prompt (before the shared ending) | Avoid (review) | Seed | Cost | Result |
|---|---|---|---|---|---|---|
| 1 | Lockpick Set `lockpick-set` | "a compact bundle of three slim steel lockpicks lying diagonally, each with a clearly different tip: a deep hook, a wavy rake and a small half-diamond, the tips fanned slightly apart, their handles bound together by a wrapped dark brown leather strap with a tiny buckle, blue-grey steel with crisp highlights along the shafts and a few fine scratches" | open tool roll, toolbox, lock, hands, tiny clutter | 6301 | $0.18, balance $3.73 | take 1 `art/gen/candidates/ui_item_lockpick_set_rd-take1.png`: a tight blue-grey bundle with a strap; small and the three tips barely differ — weak |
| 2 | Smoke Bomb `smoke-bomb` | "a small round smoke pellet of dark charcoal ceramic in three-quarter view, a short sealed metal cap on top with a tiny muted red ember glowing at its seam, worn matte surface with a few chips, soft curls of pale grey smoke rising from the cap and curling to one side, cool grey highlight on the upper curve, deep shadow underneath" | cartoon bomb, long fuse, explosion, fire, skull | 6302 | $0.18 | take 1: round black bomb + grey smoke curl — the curl reads as a fuse, so it looks like a cartoon bomb (brief's main avoid) |
| 3 | Sealed Pouch `sealed-pouch` | "a small closed drawstring pouch of dark navy cloth sitting upright in three-quarter view, its neck gathered into tight folds and tied with muted gold cord, a large round rich red wax seal pressed over the knot with a stamped crest, the wax spilling slightly over the cord, soft fabric folds with a gentle highlight on the bulging front and deep shadow in the creases" | open pouch, coins, magic glow, money-bag look | 6303 | $0.18 | take 1: navy pouch, big red seal with a stamped mark, gold cord — strong |
| 4 | Tracking Rune `tracking-rune` | "a small broken shard of slate blue-grey stone tilted in three-quarter view, chipped edges with light top faces and dark undersides, a few fine cracks, a single bare footprint carved deep into its front face glowing pale cyan, the cyan light softly spilling onto the stone around the carving" | arrows, compass, map, several footprints, text | 6304 | $0.18 | take 1: pale blue-grey tablet with a glowing cyan footprint — reads well; more slab than broken shard |
| 5 | Bone Key (`item-13`, id TBD) | "an ancient key carved from aged ivory bone, tilted diagonally, a large rounded head carved from a single knuckle bone with an open hole through it, a shaft of joined bone segments held by two thin dark bronze bands, blocky carved bone teeth, off-white bone with warm grey shadows, small cracks and chipped edges" | big cartoon skull, gore, loose bones, fragile look, metal-key look | 6305 | $0.18 | take 1: ivory key, big rounded head with a hole, bronze bands, carved teeth — strong |
| 6 | Bronze Key `key:bronze` | "a sturdy dungeon key made of bronze, tilted diagonally, a large circular ring head with an open centre, a thick round shaft with a collar below the head, chunky blocky teeth, warm bronze with a dark brown-bronze shadow side and pale gold highlights on the bevelled edges, slight green patina in the recesses" | thin or fancy key, gold instead of bronze | 6306 | $0.18, balance $2.83 | take 1: warm bronze ring-head key, green patina on the shaft, chunky teeth — strong base for the family |
| 7 | Iron Key `key:iron` | "the same sturdy dungeon key made of dark blue-grey iron, tilted diagonally, a large circular ring head with an open centre, a thick round shaft with a collar below the head, chunky blocky teeth, duller rougher surface, near-black shadows, muted grey highlights, tiny rust spots in the recesses" + `reference_images` = picked bronze | new silhouette, rust taking over, lighter than bronze | 6306 | $0.18 | take 1 (reference = bronze take 1 as a 36-colour indexed PNG, pixel-identical): same key exactly, dark blue-grey iron — APPROVED (owner: "those keys look fabulous") |
| 8 | Steel Key `key:steel` | "the same sturdy dungeon key made of bright silver-blue steel, tilted diagonally, a large circular ring head with an open centre, a thick round shaft with a collar below the head, chunky blocky teeth, clean hard surface, crisp but restrained white highlights, steel-blue shadow side" + `reference_images` = picked bronze | new silhouette, chrome glare, reading as iron | 6306 | $0.18, balance $1.39 | take 1 (same reference): same key, pale silver-blue steel with small white highlights (kept: `rd-icons` now only clears enclosed white ≥ 16 px) — APPROVED |

| 5 take 2 | Bone Key (owner: take 1 "just looks like a white key") | "an ancient key assembled from carved pieces of old bone, tilted diagonally, the head a lumpy uneven ring cut from a knobbly joint bone with a ragged hole through it, the shaft a length of thin leg bone with knobbed ends, joined to the head by a tight wrap of dark leather cord, the teeth carved as uneven notched bone spurs fixed with a small dark bronze rivet, porous pitted bone surface with small cracks and chipped edges, aged yellowed ivory with grey-brown stains in the cracks" | metal-key look, symmetric head, cartoon skull | 6315 | $0.18 | lumpy ring head, knobbed leg-bone shaft, leather wrap, spur teeth, yellowed — reads as bone; smaller than take 1 |
| 2 take 2 | Smoke Bomb (owner: take 1 "just looks like a regular bomb") | "a squat dark grey ceramic smoke canister in three-quarter view, a short wide cylinder with a row of small round vent holes around its shoulder and a flat iron lid clamped on with two thin straps, thick pale grey smoke already leaking out of the vent holes and curling up and around its sides, a tiny dull red glow inside one vent, matte charcoal glaze with chipped edges, cool grey highlight on the rim" | cartoon bomb, fuse, explosion | 6312 | $0.18 | vented canister with a strapped lid, NO smoke at all (pale smoke on white probably lost); fills the canvas — miss |
| 2 take 3 | Smoke Bomb | "a small squat charcoal-grey ceramic smoke pot sitting in the lower half of the image, … a large billowing cloud of thick grey smoke pouring out of the vents and the lid seam, rolling up and to one side and filling the upper half of the image …" on a **plain solid magenta background** | as above | 6322 | $0.18, balance $2.29 | smoke finally there, but the cloud is cut off by the top edge and magenta fringe pixels remain around it — miss |

| 2 take 4 | Smoke Bomb (owner: canister direction, compact plume) | take 3's pot, "soft compact plume … about as tall as the pot", **plain solid black background** | — | 6322 | $0.18 | lidded pot, NO smoke; black background not one flat colour (square left after fill) — miss |
| 5 take 3 | Bone Key (owner: take 2 as base, more segmented bone) | take 2's prompt with "the shaft made of three short carved vertebra-like bone segments stacked end to end with visible joints between them, slightly crooked and organic … fine cracks running along the segments" | — | 6315 | $0.18 | segmented vertebra shaft, lumpy ring, cracks, stains; bigger than take 2 — strong; one stray light pixel above the ring |
| 2 take 5 | Smoke Bomb (owner's clean brief 2026-10-09) | "a small handheld smoke canister, a compact slightly cylindrical body of dark charcoal metal with rounded shoulders, standing upright and tilted a little in three-quarter view, a fitted domed cap pressed onto the top with a thin raised rim, a band of four small round vent holes around the upper body, a few gentle wisps of light grey smoke escaping from the vents and curling softly upward and to one side, the wisps small and close to the canister, matte dark metal with subtle scuffs, a cool grey highlight along one edge and deep shadow on the other side, a tidy practical tool for escape and concealment" | bomb, fuse, grenade, pot, big cloud | 6332 | $0.18, balance $1.75 | upright charcoal canister, domed cap, vent holes, a small grey smoke wisp beside the cap — reads as a smoke device; the wisp floats a little apart from the vents. **APPROVED** (owner: "yea this works approved") → INSTALLED |
Shared ending (every row): "clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, full object visible, centered, small margin around the object, plain white background".

### Batch 16 — batch 1 v1 (superseded by v2 above): keys + the owner's bag (prompts written 2026-10-09; owner: tracking rune = footprint, rows 4–8 enriched to the cloak prompt's detail; not generated yet)

| # | Item | Prompt (before the shared ending) | Must read | Avoid | Seed | Cost | Result |
|---|---|---|---|---|---|---|---|
| 1 | Bronze Key `key:bronze` | "a bronze door key in three-quarter view, tilted diagonally, large ring bow with an open cut-out centre, thick round shaft, chunky stepped teeth, warm orange bronze with a dark brown shadow side and pale gold highlights on the bevelled edges, a little green patina in the recesses" | ring bow + stepped teeth | flat key glyph, gold instead of bronze | 6201 | $0.18 | — |
| 2 | Iron Key `key:iron` | same as 1 with "dark aged iron, blue-grey with near-black shadows, dull grey highlights, small rust-brown spots in the recesses" for the metal | same shape, clearly darker / colder than bronze | brown rust taking over | 6201 | $0.18 | — |
| 3 | Steel Key `key:steel` | same as 1 with "polished steel, cold silver-blue with crisp white highlights and a steel-blue shadow side" for the metal | brightest of the three keys | reading as iron | 6201 | $0.18 | — |
| 4 | Lockpick Set `lockpick-set` | "a small dark brown leather tool roll lying half unrolled in three-quarter view, the open inner flap lighter tan with a row of stitched pockets, three thin polished steel lockpicks fanning out of the pockets, one with a hooked tip, one with a wavy rake tip, one with a small diamond tip, a tension wrench bent at a right angle beside them, a brass snap button on the outer flap, soft creases and worn edges on the leather, bright white highlights along the steel picks, deep shadow inside the roll" | hooked pick tips fanned out of the roll | a brown blob with lines | 6204 | $0.18 | — |
| 5 | Skeleton Key `skeleton-key` | "a long antique skeleton key tilted diagonally from lower left to upper right, its bow a small carved ivory-white human skull seen in three-quarter view with dark hollow eye sockets, a nose cavity and a row of teeth, the skull set on a brass collar, a long thin brass shaft with two ring grooves, a square bit with one notch at the end, warm brass highlights along the shaft, cool grey shadows inside the skull" | skull bow | skull too small to read | 6205 | — | DROPPED: owner 2026-10-09, Skeleton Key leaves the game (`item-14`); a bone key comes instead (`item-13`) |
| 6 | Smoke Bomb `smoke-bomb` | "a round charcoal-black iron bomb in three-quarter view, an iron band with small rivets around its middle, a small brass neck cap on top with a short twisted fuse glowing red at the tip, thick rolling curls of pale grey smoke pouring up out of the fuse and drifting to one side, the smoke layered from light grey to soft white, a cold blue-white highlight on the upper curve of the sphere, deep shadow underneath" | grey smoke out of the fuse (escape, not explosion) | fire / explosion, plain black ball | 6206 | $0.18 | — |
| 7 | Sealed Pouch `sealed-pouch` | "a small plump drawstring pouch of deep navy blue velvet sitting upright in three-quarter view, its neck gathered tight into ruffled folds and wrapped with gold cord, a large round bright red wax seal pressed over the cord knot with a stamped emblem in it, the cord ends hanging down one side with small gold tassels, a soft highlight on the bulging front, dark shadows in the folds and under the neck" | big red wax seal on the knot | brown sack, seal missing | 6207 | $0.18 | — |
| 8 | Tracking Rune `tracking-rune` | "a jagged broken shard of slate-grey stone standing tilted in three-quarter view, thick with chipped edges, light grey top faces and dark grey undersides, a single bare footprint carved deep into its front face and glowing bright cyan, three faint smaller cyan footprint marks trailing off behind it toward the edge, a small cyan glow spilling onto the stone around the carving" | glowing footprint rune | generic glowing circle; reading as the Footprints item | 6208 | $0.18 | — |
| 8 alt | Tracking Rune (alternate) | "a pointed pale crystal pendant on a short dark leather cord, a cyan footprint rune glowing inside the clear crystal, sharp white highlights on the facets, a dark teal shadow side, the cord looped at the top" | footprint inside the crystal | looking like a gem item | 6218 | $0.18 | only if 8 misses |

Set review: metals for the keys only; leather + steel, charcoal + grey smoke, navy + red, slate + cyan footprint — no two share a palette; silhouettes: three diagonal keys (one family), a roll, a long skull key, a round bomb with smoke plume, a pouch, a jagged shard.

### Batch 16 — batch 2: protections (APPROVED — owner: "oh man they look good!"; generated + installed 2026-10-09; sheet `/art/icons-b2-take1.png`, hotbar `/art/icons-b2-hotbar-zoom.png`, modal `/art/icons-b2-modal-1280.png`)

Same settings and shared ending as batch 1. All three are held protections that each stop one hostile item, so they must not look alike: a heater shield (steel + blue), a hand mirror (silver + glass), an iron tether stake in stone (iron + stone + magenta portal ring; owner 2026-10-03: the ring is the portal's magenta; 2026-10-09: no ship anchor, more medieval).

| # | Item | Prompt (before the shared ending) | Must read | Avoid (review) | Seed | Cost | Result |
|---|---|---|---|---|---|---|---|
| 1 | Shield `shield` | "a sturdy heater shield tilted slightly in three-quarter view, a thick polished steel rim with small rivets all around the edge, the face painted deep royal blue with a raised silver crest of a simple upward chevron in the centre, a few dents and scratches in the paint showing steel underneath, bright highlight along the top rim, darker blue toward the bottom point, visible thickness on one side edge" | steel rim + blue face + chevron crest | round wooden buckler (brown default), flat emblem with no rim, text or letters | 6401 | $0.18 | take 1 `art/gen/candidates/ui_item_shield_rd-take1.png`: heater shield, steel rim, royal-blue face, silver chevron — strong; the owner saw pixels missing on the top rim → a pure-white rim highlight enclosed by the rim had been cleared as a "hole" by rd-icons; hole clearing is now opt-in (keys only), the take is untouched — INSTALLED |
| 2 | Mirror Charm `mirror-charm` | "a small ornate hand mirror tilted in three-quarter view, an oval silver frame with tiny beaded edging, a short silver handle ending in a little loop with a dangling charm ring, the glass a pale cyan-white reflective surface with one bold diagonal white glint across it, a soft violet sheen at the glass edge, cool grey shadow on the back of the frame" | the bright diagonal glint on the glass | round medallion that reads as a coin or shield, gold frame (brown/gold default) | 6402 | $0.18 | take 1: oval silver hand mirror, beaded frame, charm ring on the handle; the "dark streaks" were the same hole bug (white glass cut out); with the fix: pale glass + clean diagonal glint — INSTALLED |
| 3 | Portal Anchor `portal-anchor` (owner: no literal ship anchor, more medieval) | "a heavy hand-forged iron tether stake driven into a small chunk of grey flagstone, tilted slightly in three-quarter view, a thick square-sectioned shaft with hammer marks, a big round ring head at the top with a short length of heavy iron chain hanging from it, a glowing magenta portal ring with a swirling dark violet centre set into the ring head, magenta light softly catching the iron and the stone, matte dark iron with cool grey highlights and near-black shadows, cracks in the stone around the stake" | iron stake pinned in stone + magenta portal ring | ship anchor, plain nail, a glow so big it hides the stake | 6403 | $0.18, balance $0.85 | take 1: iron stake on a stone base, magenta portal swirl in the ring head, chain hanging — medieval, not a ship anchor; owner: "i like the portal anchor alot"; white background boxed in under its base against the bottom edge now cleared (fill seeds from every edge pixel) — INSTALLED |
| 3 alt | Portal Anchor (alternate) | "a squat medieval iron-bound stone weight in three-quarter view, a rough grey block wrapped in two dark iron bands with rivets, a heavy iron ring on top with a short chain, a glowing magenta portal rune carved into its front face with a swirling violet centre, magenta light softly spilling onto the bands" | heavy weight + magenta portal rune | ship anchor, plain rock | 6413 | $0.18 | only if 3 misses |

### Batch 16 — batch 3: movement (generated 2026-10-09, sheet `/art/icons-b3-take1.png`)

Same settings and shared ending. Three relocation items, each its own object and palette: a jade return stone (green + copper), a crystal die (deep violet + silver), two chained gems (ruby + emerald + dark silver). Kept clear of colours already taken: cyan (tracking rune), royal blue (shield), magenta (portal anchor).

| # | Item | Prompt (before the shared ending) | Must read | Avoid (review) | Seed | Cost | Result |
|---|---|---|---|---|---|---|---|
| 1 | Recall Stone `recall-stone` — back to the labyrinth's entrance | "a palm-sized smooth oval stone of polished sea-green jade tilted in three-quarter view, an inward spiral carved deep into its face that glows soft warm white toward the centre, the stone held in a thin twisted copper wire cradle with a small loop at the top, darker green veins in the jade, a bright highlight on the upper curve, deep green shadow underneath" | inward spiral (= return) | flat grey disc, arrow glyph, a hearth or house icon | 6501 | $0.18 | take 1: smooth sea-green jade oval, cream inward spiral; no copper cradle — clean, a little plain |
| 2 | Random Teleport `random-teleport` — to a random room | "a twelve-sided die cut from deep violet crystal, tumbling mid-roll and tilted at an angle, its faces edged in thin silver with tiny engraved swirl marks, the face toward us glowing with a swirling white-violet vortex, a few small sparkles flying off its corners, sharp white highlights on the facets and dark purple shadows" | a die (= random) with a vortex face | a plain gem, a round orb, magenta (the portal anchor's colour) | 6502 | $0.18 | take 1: violet crystal d12 with silver edges, engraved numbers, swirling vortex face, a sparkle — strong |
| 2 alt | Random Teleport (alternate) | "a small torn parchment scroll half unrolled, a swirling deep violet vortex sigil drawn on it with a few star sparkles spinning out of it, curled singed edges, a broken cord hanging from one end" | vortex scroll | only if 2 misses | 6512 | $0.18 | — |
| 3 | Swap Stone `swap-stone` — swaps places with a rival team | "two small polished gemstones, one ruby red and one emerald green, each set in its own dark silver ring, the two rings linked together in a figure-eight by a short silver chain, a faint glowing trail curving from each gem toward the other, sharp highlights on both gems, cool grey shadows on the silver" | two linked gems of different colours | one gem, arrows, blue (the shield's colour) | 6503 | $0.18, balance $24.95 (owner topped up) | take 1: two dark silver rings with a ruby and an emerald, linked — but the "glowing trail" became a big pale peach/green disc behind them (RD's own pixels, not background) and the rings read as jewellery — miss |
| 3 take 2 | Swap Stone | "two large polished faceted gemstones side by side and tilted in three-quarter view, a ruby red one on the left and an emerald green one on the right, each held in a heavy dark silver bezel setting, the two settings joined by a short twisted silver bar between them, bright white highlights on the gem facets, deep red and deep green shadows inside the gems, cool grey shadows on the silver" | two big gems joined | trail / glow disc | 6523 | $0.18 | big ruby + emerald in silver bezels joined by a bar — strong |
| 3 take 3 | Swap Stone (owner's brief 2026-10-09: one split stone, two cores, crossing twist; colours ruby + emerald — cyan / blue / magenta / violet are taken) | "a single compact enchanted stone, a smooth dark charcoal slate oval tilted slightly in three-quarter view, split down the middle by a thin bright seam into two mirrored halves, a glowing ruby red gem set into the left half and a glowing emerald green gem set into the right half, a thin twisted ribbon of light crossing over the seam in a figure-eight, red on one side turning green on the other, linking the two gems, the stone with chipped edges, a cool grey highlight along its top edge and deep shadow underneath, a soft restrained glow around each gem" | one stone, two cores, figure-eight | arrows, swirl, two loose stones | 6533 | $0.18, balance $24.41 | dark slate disc split by a diagonal seam, ruby left, emerald right, red→green figure-eight ribbon — matches the brief (`/art/icons-b3-swap.png`); owner: "ooh i like the new one"; batch APPROVED ("man they look so cool") → INSTALLED with recall stone t1 + random teleport t1 (`/art/icons-b3-hotbar-zoom.png`, `/art/icons-b3-modal-1280.png`) |

Note 2026-10-09: a second session generated batch 3 takes 1 in parallel (commit `2d2dfb0`, same prompts + seeds, same file names); its verdicts are the take-1 rows above.

### Batch 16 — batch 4: locators (APPROVED — owner: "yes they all look great!"; INSTALLED compass t1, boss locator t2, ancient compass t1; `/art/icons-b4-hotbar-zoom.png`, `/art/icons-b4-modal-1280.png`)

Same settings and shared ending. Three "where is it" items that must not all become round compasses: a practical pocket compass (uncommon: iron + brass + red needle), a dowsing pendulum (legendary boss finder: black iron + ember crystal + horned skull charm), an astrolabe (legendary special-room finder: pale stone + gold + amber star).

| # | Item | Prompt (before the shared ending) | Must read | Avoid (review) | Seed | Cost | Result |
|---|---|---|---|---|---|---|---|
| 1 | Dungeon Compass `dungeon-compass` — points N/E/S/W toward the boss teleport room | "a sturdy pocket compass in three-quarter view with its hinged lid flipped open behind it, a round dark iron case with a brass rim and a small brass ring at the top, a pale cream dial with four bold cardinal tick marks, a long needle with a bright red tip pointing to one side, a glass cover with one small white glint, cool grey highlights on the iron, deep shadow inside the open lid" | red-tipped needle in an open pocket compass | brown wooden compass, flat circle, letters N E S W | 6601 | $0.18 | take 1: open pocket compass, iron case + brass rim, cream dial, red needle, lid behind — strong |
| 2 | Boss Locator `boss-locator` — reveals the boss teleport room | "a dark iron dowsing pendulum hanging from a short chain, a sharp glowing ember-orange crystal point at the bottom pointing straight down, a small horned skull charm of dark iron fixed where the chain meets the crystal, the crystal lit from within with a bright yellow core and deep orange edges, a faint orange glow below the tip, cool grey highlights on the chain links" | glowing crystal point + horned skull | a compass, a red gem (the swap stone's ruby), a big cartoon skull | 6602 | $0.18 | take 1: iron pendulum on a looping chain; the "glow below the tip" became a flame, so it reads as a rocket / torch; skull tiny — miss |
| 2 take 2 | Boss Locator | "a dowsing pendulum hanging point-down, a long sharp faceted crystal shard of deep ember orange with a bright yellow core, capped at the top by a dark iron horned skull the same width as the crystal, a short loop of dark iron chain above the skull, sharp white highlights on the crystal facets, deep red-orange shadows inside the crystal, cool grey highlights on the iron" | crystal + horned skull | flame, rocket | 6612 | $0.18, balance $23.69 | take 2: long orange crystal shard capped by a dark horned skull, diagonal — reads; could also pass for a crystal dagger |
| 3 | Ancient Compass `ancient-compass` — finds the nearest special room and its kind | "an ancient astrolabe in three-quarter view, a disc of pale carved stone held in two crossing thin gold rings, small engraved symbols around its rim, a pointed gold arm across the face, a glowing amber star-shaped gem set in the centre, chipped edges on the stone, warm highlights on the gold, cool grey shadows on the stone" | crossing rings + amber star centre | a plain compass like the Dungeon Compass, brown default, text | 6603 | $0.18 | take 1: pale carved stone disc with rim symbols, a gold ring around it, gold arm, glowing amber star — strong; one stray pixel above it |

### Batch 16 — batch 5: scouting (INSTALLED 2026-10-09: clairvoyance t1, oracle eye t1, footprints t3 — owner: "this looks good enough"; `/art/icons-b5-hotbar-zoom.png`, `/art/icons-b5-modal-1280.png`)

Same settings and shared ending. Three scouting items: a crystal orb (Clairvoyance: reveals one unknown room), an eye amulet (Oracle Eye: rooms in one direction), a trail of prints (Footprints: did rivals pass through a room). Footprints must not echo the tracking rune (a glowing cyan footprint carved in stone): ink on parchment, no glow. Colours kept off the taken ones (cyan, royal blue, magenta, violet, ruby, emerald, jade, amber).

| # | Item | Prompt (before the shared ending) | Must read | Avoid (review) | Seed | Cost | Result |
|---|---|---|---|---|---|---|---|
| 1 | Clairvoyance `clairvoyance` | "a crystal orb of pale milky-white glass resting on a black iron stand with three curled claws, drifting silver mist swirling inside the orb, and in its centre a tiny warm gold glowing doorway as if seen from far away, a bright white highlight on the upper curve of the glass, cool grey shadow under the orb, dark shadow between the claws" | glowing doorway inside the orb | violet or blue crystal ball (taken colours), an eye | 6701 | $0.18 | take 1: milky-white orb on a black three-claw stand, small gold doorway inside — reads; a little blank (no visible mist) |
| 2 | Oracle Eye `oracle-eye` | "an amulet carved from polished black obsidian in the shape of an almond-shaped open eye, rimmed in thin bright silver, a large gold-yellow iris with a black slit pupil glancing hard to one side, a short silver loop at the top for a cord, sharp white highlights on the obsidian, a small glint on the iris" | eye glancing to one side (= a direction) | a crystal ball, a face, a red or blue iris | 6702 | $0.18 | take 1: black obsidian almond eye, silver rim + loop, big gold slit iris (looking straight, not sideways) — strong |
| 3 | Footprints `footprints` | "a long strip of pale cream parchment curling at both ends, tilted in three-quarter view, a trail of four small dark ink boot prints walking across it from one end to the other, a few smudges of dirt beside the prints, soft shadows in the curled ends, warm highlights on the paper" | a trail of prints walking across | a glowing footprint, stone (= the tracking rune), a map with routes | 6703 | $0.18 | take 1: curled parchment with small dark marks — read as dots, not boot prints — miss |
| 3 take 2 | Footprints | "a strip of pale cream parchment curling at both ends, tilted in three-quarter view, two large dark brown boot prints stamped on it one ahead of the other as if walking, each print with a clear rounded toe, a narrow middle and a separate square heel, a few dirt smudges around them …" | two big boot prints | dots | 6723 | $0.18, balance $22.97 | take 2: bigger brown blotches — reads as a stained scroll, not prints — miss |
| 3 take 3 | Footprints (owner: "more like the marauders map" — inspired, no text / banners) | "an old magical parchment map folded into three tall panels and half opened like a leaflet, standing slightly angled in three-quarter view, aged yellowed paper with dark fold creases between the panels, thin brown ink lines of dungeon corridors and small square rooms drawn across it, a trail of small black ink footprints in left and right pairs walking along the corridors from one panel to the next, worn torn edges, soft shadows in the folds, warm highlights on the paper" | folded map + walking trail | dots, text | 6733 | $0.18, balance $22.79 | take 3: three-panel folded map, brown corridor lines, small black step marks along them — reads as a folded magic map; the steps are tiny dashes |
| 3 alt | Footprints (alternate) | "a single square flagstone tile seen at an angle, a trail of three dark muddy boot prints crossing it, flecks of dried mud, chipped corners, cool grey stone with warm brown mud" | muddy prints on a tile | glow, cyan | 6713 | $0.18 | only if 3 misses |

### Batch 16 — batch 6: maps (INSTALLED 2026-10-09: ink t2 — owner: "ink take 2 looks good!" — + treasure map t1; `/art/icons-b6-hotbar-zoom.png`, `/art/icons-b6-modal-1280.png`)

Same settings and shared ending. Footprints is now a folded three-panel map, so neither of these may be a folded parchment: Cartographer's Ink is an ink bottle + quill (black glass + white feather + brass), the Treasure Map a rolled scroll with a red X (cream + red ribbon).

| # | Item | Prompt (before the shared ending) | Must read | Avoid (review) | Seed | Cost | Result |
|---|---|---|---|---|---|---|---|
| 1 | Cartographer's Ink `cartographers-ink` — reveals one room's exits | "a squat round ink bottle of thick black glass with a short neck and a cork pushed in at an angle, a long pale grey-white quill feather leaning out of it, a drip of glossy black ink running down the side of the bottle, a thin brass band around the neck, a bright white highlight on the glass, a small dark ink puddle at its base" | black ink bottle + white quill | a folded map, brown bottle, purple or blue ink | 6801 | $0.18 | take 1: good bottle + quill, but RD drew it on a white card over a tan backdrop (part of the image, quill crosses the card edge) — unusable without editing |
| 1 take 2 | Cartographer's Ink | take 1's prompt + "the bottle alone with nothing behind it" | — | card / backdrop | 6821 | $0.18 | take 2: black glass bottle, brass band, cork, white quill, ink puddle, clean background — strong |
| 2 | Treasure Map `treasure-map` — marks an unopened chest | "a rolled parchment scroll half unrolled and lying at an angle, the rolled end tied with a bright red ribbon in a bow, the open part showing a dotted ink path leading to a big bold red X, curled torn edges, warm cream paper with soft brown shadows in the roll" | rolled scroll + big red X | a folded map (= Footprints), compass rose, text | 6802 | $0.18, balance $22.25 | take 1: half-unrolled scroll, red ribbon bow on the roll, dotted path to a red X — strong; clearly not the folded Footprints map |
| 2 alt | Treasure Map (alternate) | "a small corked glass bottle lying on its side with a rolled parchment map inside, a red X just visible on the paper through the glass, a few bright highlights on the glass, a twist of string around the cork" | map in a bottle | only if 2 misses | 6812 | $0.18 | — |

### Batch 16 — batch 7: sabotage (INSTALLED 2026-10-09: glove t1, curse t2, contract t1 — owner: "i like them alot"; `/art/icons-b7-hotbar-zoom.png`, `/art/icons-b7-modal-1280.png`)

Same settings and shared ending. Hostile items, so a darker, meaner set: a thief's glove (black leather + a stolen gold ring; the owner's brief says "no hands", so the hand is a glove, an object), a cursed weight (ashen iron + sickly yellow-green runes), a blood contract (black vellum + blood red; not cream parchment like the three map items).

| # | Item | Prompt (before the shared ending) | Must read | Avoid (review) | Seed | Cost | Result |
|---|---|---|---|---|---|---|---|
| 1 | Thief's Hand `thiefs-hand` — steals one item from a rival | "a thief's glove of soft black leather in three-quarter view, the fingers curled tight in a grabbing fist around a small stolen gold ring that sticks out between them, a short cuff with a thin strap and a dull silver buckle, stitched seams along the fingers, cool grey highlights on the knuckles, deep shadow inside the fist, a bright glint on the gold ring" | grabbing glove + stolen gold ring | a bare or skeletal hand, gore, a coin bag | 6901 | $0.18 | take 1: black leather fist with a buckled cuff, gold ring glinting between the fingers — good; ring small |
| 2 | Curse of Burden `curse-of-burden` — makes a rival's task heavier | "a heavy cursed iron weight shaped like a squat bell with a thick handle on top, ashen dark grey iron covered in cracks, sickly yellow-green curse runes glowing in the cracks, a broken iron shackle and a short length of chain hanging from the handle, a faint yellow-green haze rising off it, cold highlights on the top edge, deep shadow underneath" | heavy weight + glowing curse runes | skull, purple magic, a plain kettlebell with no curse | 6902 | $0.18 | take 1: plain grey bell weight, no runes or glow, white hole in the handle — miss (not cursed) |
| 2 take 2 | Curse of Burden | "a heavy cursed iron weight shaped like a squat bell with a solid knob handle on top, dark ashen iron split by wide jagged cracks that glow bright sickly yellow-green from inside like veins, a band of glowing yellow-green curse runes carved around its middle, a heavy black chain wrapped once around its base, sickly green light spilling onto the iron around the cracks …" | glowing runes | plain weight | 6922 | $0.18 | take 2: dark iron weight, band of glowing yellow-green runes, chain round the base — reads cursed (no cracks) |
| 3 | Blood Contract `blood-contract` — binds a rival to a task | "a curled contract of dark grey-black vellum pinned through its top by a small iron nail, lines of faded silver writing marks across it, a large blood-red thumbprint signature in the lower corner with one fat drop of blood dripping from the bottom edge, curled torn edges, a dull sheen on the vellum, deep shadows in the curl" | blood thumbprint + dripping drop | cream parchment (= the map items), red wax seal (= the sealed pouch), readable text | 6903 | $0.18, balance $21.53 | take 1: dark vellum pinned by a nail, silver writing lines, red thumbprint — reads; no blood drop, and a word-like line at the top (pseudo-text) |

### Batch 16 — batch 8: rewards (INSTALLED 2026-10-09: coin t1, greedy claw t2, sack t1 — owner: "looks good"; `/art/icons-b8-hotbar-zoom.png`, `/art/icons-b8-modal-1280.png`)

Same settings and shared ending. Reward helpers: a lucky coin (silver + green clover; gold is all over the set already), a greedy talisman (Greedy Hands: the next reward offers three of one rarity — so a golden claw clutching three gems; the thief's glove already covers "hand"), a scavenger sack (brown burlap is the real material, kept apart from the navy sealed pouch).

| # | Item | Prompt (before the shared ending) | Must read | Avoid (review) | Seed | Cost | Result |
|---|---|---|---|---|---|---|---|
| 1 | Lucky Coin `lucky-coin` — reroll one reward offer | "a thick old silver coin tilted mid-flip in three-quarter view so its edge shows, a raised four-leaf clover stamped on its face and enamelled bright green, a reeded rim, a worn bright silver highlight across the top, cool blue-grey shadow on the edge" | silver coin + green clover | a gold coin, a flat circle, a dollar or text | 7001 | $0.18 | take 1: thick silver coin mid-flip, big green enamel clover, reeded rim — strong |
| 2 | Greedy Hands `greedy-hands` — next reward offers three of one rarity | "a gold talisman shaped like a grasping claw with three curled talons, each talon clutching a different small gem, one sapphire, one emerald, one ruby, a short gold loop at the top, polished gold with warm highlights and deep amber shadows between the talons, a bright glint on each gem" | claw clutching three gems | a human hand or glove (= Thief's Hand), coins | 7002 | $0.18 | take 1: dull gold claw with three gems, but drawn on a pale pink card over a cream backdrop (two flat colours) — unusable without editing |
| 2 take 2 | Greedy Hands | take 1's prompt + "the talisman alone with nothing behind it" | — | card / backdrop | 7022 | $0.18 | take 2: bright gold claw pendant, big sapphire at its heart, sapphire / emerald / ruby on the talons, clean background — strong |
| 3 | Scavenger Bag `scavenger-bag` — next Monster Room gives an extra common item | "a battered burlap sack with patches stitched on it, its neck tied loosely with frayed rope, bulging and overflowing at the top with odds and ends: a small bone, a rusty dagger hilt, a brass gear and a bent spoon sticking out, coarse woven texture, soft highlights on the bulge, deep shadow under the rope" | bulging sack with junk sticking out | a neat pouch or coin bag (= Sealed Pouch), gold coins | 7003 | $0.18, balance $20.81 | take 1: patched burlap sack, frayed rope, bone + dagger + spoon sticking out — strong; clearly not the sealed pouch |

### Batch 16 — batch 9: mimics (generated 2026-10-09, sheet `/art/icons-b9-take1.png`)

Same settings and shared ending. The mimic set shares one cue — sharp teeth — but each its own object: a magnifying glass that shows a grin (detector: brass + glass), a baited hook (lure: iron hook + gold coin + red-and-white float), a toothy chest (bait chest: dark wood + iron bands + red tongue).

| # | Item | Prompt (before the shared ending) | Must read | Avoid (review) | Seed | Cost | Result |
|---|---|---|---|---|---|---|---|
| 1 | Mimic Detector `mimic-detector` — is a known chest a mimic? | "a brass-framed magnifying glass tilted in three-quarter view, a short dark wooden handle with a brass collar, the round glass lens showing a small wide grin of sharp white teeth inside it as if seen through the glass, a curved white glint across the lens, warm highlights on the brass rim, cool blue-grey tint on the glass" | lens that reveals teeth | a plain magnifier, an eye (= Oracle Eye), a whole chest | 7101 | $0.18 | take 1: brass magnifying glass, wooden handle, a sharp-toothed grin showing in the blue-grey lens — strong |
| 2 | Mimic Lure `mimic-lure` — next normal chest becomes a mimic | "a curved dark iron fishing hook hanging from a short line, baited with a single shiny gold coin pierced on the hook, a small round red and white float on the line above it, a sharp barbed point, bright glint on the coin, cool grey highlights on the iron" | hook baited with a gold coin | a fish, a worm, a chest | 7102 | $0.18 | take 1: dark iron hook through a shiny gold coin, red-and-white float on the line above — strong |
| 3 | Bait Chest `bait-chest` — leaves a mimic trap for rivals | "a small dark wooden treasure chest in three-quarter view, banded with dark iron and a brass lock plate, its lid lifted slightly open showing rows of sharp white teeth along the edges and a long red tongue lolling out over the front, a single yellow eye peering from the dark gap, deep shadow inside, warm highlights on the wood" | a chest with teeth and a tongue | a normal chest, gore, a huge monster | 7103 | $0.18, balance $20.27 | take 1: dark wooden iron-banded chest, lid open on rows of teeth, red tongue lolling out — strong (the eye did not render) |

## Item idle loops (`item-anim-01`) — Retro Diffusion animations

Settings: `rd_advanced_animation__subtle_motion` via `start_inference_job`, `input_image` = the approved still padded 48 → 64 px transparent (`node scripts/png-indexed.mjs <still> <out> --pad 64`), 64×64, `frames_duration` 8, `return_spritesheet: true` (256×128, 4 × 2 frames). Output in `art/gen/candidates/anim/`; preview strip + page in `client/public/art/anim-*`. $0.25 per loop.

| # | Item | Prompt | Cost | Result |
|---|---|---|---|---|
| 1 | Cloak of Invisibility (test) | "the hooded cloak hangs in place and gently sways, its hem rippling softly as if in a light draft" | $0.25, balance $20.02 | take 1: 8 even frames, seamless loop (≈ 150–250 px change per frame, wrap included), gentle hem sway; RD redrew the cloak slightly (slimmer, more pointed hem than the still). Owner: "animated well but not really what I was going for" → no RD item loops; the modal uses the code-drawn Item Showcase instead (`item-anim-01`) |

### Showcase concepts (owner 2026-10-10: "4 different animation concepts … for each rarity", RD instead of code)

Same settings as the cloak loop above but 12 frames (`frames_duration` 12, sheet 256×192 = 4 × 3 frames of 64 px), input = `ui_item_cloak_01` padded 48 → 64. Prompt per take (owner's brief, condensed; the rarity line and the concept hint change):

"A {Rarity}-quality item shown in an inventory modal, presented as {feel}. The item itself stays mostly static: no bob, rotation, bounce or noticeable deformation. Elegant, slow and readable at small scale; the game is presenting an important item, the item is not alive. Concept: {hint}."

feel — common: "a plain but worthwhile item"; uncommon: "something a little special"; rare: "something valuable and magical"; legendary: "a priceless legendary treasure". Hints a–d (from the owner's list): glow and aura · shimmer and moving light · sparkles and drifting motes · subtle magical accents. Seeds 9001–9004 / 9101–9104 / 9201–9204 / 9301–9304. $0.25 each; jobs that RD failed (502 "Unable to run inference", 5 of the first 16 when sent together) were not charged and were re-run one at a time.

Files: `art/gen/candidates/anim/showcase_<rarity>_cloak-<a–d>.png`, strips + looping page https://runecrawl-dev.matsv.me/art/showcase-rd/index.html.

First look (rare a–d, legendary b/c, uncommon a, common a): RD moves / re-draws the cloak in nearly every take (sway, hem changes) despite "stays mostly static"; the effects are small (a purple outline glow building up, a few specks / motes, white edge flashes, a faint halo arc) and do not clearly escalate with rarity.

### Showcase VFX, text only (owner 2026-10-10: "I DO NOT WANT TO SEND THE ICON … just some vfx animations that we can put the item over")

`rd_animation__vfx`, 96 × 96, `remove_bg`, `return_spritesheet` (4 × 4 grid = 16 frames), **no item image**, $0.07 each. Strips via `node scripts/rd-anim-strip.mjs <sheet> <strip> 96 --clear-black` (only the leftover black background → transparent). Looping page with the cloak placed on top: https://runecrawl-dev.matsv.me/art/showcase-vfx/index.html.

| Round | Seeds | Prompt pattern | Result |
|---|---|---|---|
| 1 (4 takes, $0.28) | 9401–9403, 9411 | "<direction>; a looping showcase effect framing an empty space in the centre where an item will be placed; nothing in the middle; slow, calm and elegant; on a plain black background" | taken literally: stone frames, a box, ornamental borders → `v1_showcase_*`, discarded |
| 2 (12 takes, $0.84) | 9501–9503, 9511–9513, 9521–9523, 9531–9533 | "<direction>; a centred magical effect radiating outward from the middle of the image, filling most of the frame; no border, no frame, no objects; slow, calm and elegant; on a plain black background" | clean, but most effects are small (~30 px) and centred, so the 48-px item hides them; rare-1 (blue ring) frames the item well; rare-2 came out as three wisp pillars; legendary-2 as a burning ground patch |

Round-2 directions: common — faint warm light glow / a few quiet drifting dust motes of light / a single soft white glint of light now and then; uncommon — gentle green-tinted magical glow / soft shimmering green ring of light / a few small twinkling green and white sparkles; rare — blue arcane aura / small motes of blue light slowly circling / shimmering blue halo of light; legendary — golden radiance / golden sparkles and embers rising / regal golden halo with star glints. Files: `art/gen/candidates/vfx/showcase_<rarity>-<n>.png`.

**Round 3 — rings and halos (owner OK, 8 planned × $0.07; 6 delivered = $0.42, balance $14.62).** Suffix: "one large circular ring of glowing light, wide and open in the middle, filling most of the image; no objects; slow, calm and elegant; on a plain black background". Files `art/gen/candidates/vfx/showcase_r3_<rarity>-<n>.png`, strips `client/public/art/showcase-vfx/r3-<rarity>-<n>.png`.

| Take | Seed | Direction | Result |
|---|---|---|---|
| common-1 | 9601 / 9603 | a faint warm amber ring of soft light for a plain item | RD 502 three times (not charged) — missing |
| common-2 | 9602 | a soft warm halo of gentle light with a single small glint for a plain item | small (~34 px) warm ring, peeks out behind the item |
| uncommon-1 | 9611 | a soft green shimmering ring of light for an uncommon item | **large green ring (~76 px) around the item — works** |
| uncommon-2 | 9612 | a soft green halo of light with small twinkling white sparkles for an uncommon item | dark green chain of rings across the whole frame — unusable |
| rare-1 | 9621 | a blue arcane ring of light with small motes slowly circling it for a rare magical item | small (~28 px) blue ring with flares — hidden by the item |
| rare-2 | 9622 | a shimmering blue halo of light for a rare magical item | RD 502 twice (not charged) — missing |
| legendary-1 | 9631 | a regal golden halo with star glints for a legendary treasure | small (~38 px) bronze ring — hidden by the item |
| legendary-2 | 9632 | a radiant golden ring of light with bright sparkles for a legendary treasure | **large gold ring (~72 px) with glints travelling round it — works** |

### Showcase effect pieces (owner 2026-10-10: "the animations you made which were ok … that route but with RD" — the code showcase's glow / sparkles / glints / motes, each as its own small RD VFX loop the engine places around the still item; owner OK for 8 × $0.07)

`rd_animation__vfx`, `remove_bg`, `return_spritesheet`, no item image. 8 takes = $0.56, balance $14.13. Review page (pieces placed around the cloak per rarity, take pickers): https://runecrawl-dev.matsv.me/art/showcase-vfx/pieces.html. Files `art/gen/candidates/vfx/piece_*.png`, strips `client/public/art/showcase-vfx/piece-<piece>-<n>.png`.

| Take | Size | Seed | Prompt | Result |
|---|---|---|---|---|
| sparkle (32 px) | 32 | 9701 | "a tiny warm white and gold star-shaped sparkle twinkling in and out; on a plain black background" | a dark night-sky tile — `piece_32px_sparkle.png`, unusable |
| glint (32 px) | 32 | 9711 | "a brief tiny warm white glint of light that flashes and fades; on a plain black background" | 8 × 8 grid of tiny figures — `piece_32px_glint.png`, unusable; **32 px is too small for this model** |
| sparkle-1 | 48 | 9701 | as above | a sparkle on a navy sky with a ground line (background not removed) |
| glint-1 | 48 | 9711 | as above | a little creature — unusable |
| motes-1 | 48 | 9721 | "a few tiny warm white and gold specks of light drifting slowly and fading; on a plain black background" | specks on a dark blob, only 7 frames |
| glow-1 | 64 | 9731 | "a soft round warm white and gold glow of light gently pulsing; on a plain black background" | a framed panel with a moon in the corner — unusable |
| **sparkle-2** | 48 | 9702 | sparkle prompt, **`bypass_prompt_expansion`** | **clean small gold star twinkles, no scene — usable** (12 frames, each a slightly different sparkle) |
| glow-2 | 64 | 9732 | glow prompt, `bypass_prompt_expansion` | clean, but every frame is a different orb/medallion — not one glow pulsing |

**Finding:** RD's automatic prompt expansion turns small-effect prompts into scenes/creatures; with `bypass_prompt_expansion` the output is clean. Use ≥ 48 px.

## Batch 17 — Board HD, ToA (`art/BOARD-HD.md`, owner 2026-10-11: board in the detailed item style, ~$15)

### `board-hd-01` floor — `rd_pro__default` 128×128 (1×), `bypass_prompt_expansion`, 2 images per row

| takes | settings | prompt | cost | verdict |
|---|---|---|---|---|
| a, b | `tile_x` + `tile_y` ON | "top-down view of an ancient desert tomb floor, large worn rough-cut sandstone slabs in a loose irregular grid, thin dark mortar joints, soft shallow chips on the slab edges, a faint dusting of sand, warm dark brown and muted ochre tones, low contrast, calm and even flat lighting, no symbols, no objects, no cracks across slabs" | $0.36, balance $13.77 | **Unusable:** a ~64-px tile in the middle of a grey frame full of red pseudo-text, the same frame in both takes. |
| c, d | `tile_x` + `tile_y` ON | "A seamless floor texture that fills the entire image edge to edge, no border, no frame, no background, no text. Seen straight from above: the floor of a dark ancient desert tomb, large worn rough-cut sandstone slabs of uneven sizes laid in a loose irregular pattern, thin dark brown mortar joints, soft shallow chips on the slab edges, a faint dusting of sand in the joints. Dark warm brown and muted dusty ochre, low contrast, calm, evenly lit, no highlights, no symbols, no objects." | $0.36, balance $13.41 | **Unusable, identical frame + red text in the same pixels** → not the prompt: RD Pro with BOTH tiling flags at 128×128 is broken. Do not use tile flags at this size. |
| **e, f** | tiling OFF (at 1× the room floor is ONE 128×120 piece, it never repeats inside a room) | as c, d without "seamless" | $0.36, balance $13.05 | **Clean.** e: lum 87, 29 colours, lighter and darker slabs mixed (busier). f: lum 80, 33 colours, calmer, strong dark joints. In a real room: `/art/board-hd-01-floor-compare.png` (old · e · f), full screens `/art/board-hd-01-old-1920.png`, `-takeE-1920.png`, `-takeF-1920.png`. My pick **f**; awaiting the owner. |

Owner 2026-10-11: "i like take F the most but the floors need a bit more variation in tiles so not every room looks exactly alike can you also do the passage floors?" → **F INSTALLED untouched as `floor_base_01`** (`scale: 1`).

| takes | settings | prompt | cost | verdict |
|---|---|---|---|---|
| v1–v4 | `reference_images` = take F, 4 images | "The same tomb floor as the reference: the same rough worn sandstone slabs, the same dark brown mortar joints, colours, darkness and even lighting, but a different arrangement of slabs of uneven sizes. Fills the entire image edge to edge, no border, no frame, no text. Seen straight from above, low contrast, calm, no highlights, no symbols, no objects." | $0.72, balance $12.33 | **Not usable — the reference pins the layout** (as with the hotbar wells): v3 + v4 near copies of F, v1 grey-green, v2 a loud diagonal herringbone. |
| **p1–p4** | no reference, **`input_palette` = F's 33 colours**, 4 images | take e/f prompt unchanged | $0.72, balance $11.61 | **New slab layouts in F's colours**, but darker (lum 58–66 vs F 80). p3 (darkest, huge slabs) left out; **p2 → `floor_base_02`, p4 → `floor_base_03`, p1 → `floor_base_04`** (a 4th variant, `FLOORS` in `roomKit.ts`). Overview `/art/board-hd-01-floor-variants.png` (F · p1 · p2 · p3 · p4); in place `/art/board-hd-01-variants-zoom.png`, `-1920.png`, `-1280.png`. Recipe for later variants: same prompt + `input_palette` of the approved part, never the part itself as reference. |

Passages: `scripts/board-hd-passages.mjs` cuts the door pieces' and corridors' floor from take F (untouched crop) and keeps the legacy jamb lines / corridor wall bands ×2 until the HD walls ($0).

Owner 2026-10-11: "the passages and the rooms floors need to line up better" → passages v2 ($0): each passage is ONE continuous strip of `floor_base_04` (horizontal 80×44 at (15,82), vertical 88×44 at (70,24), chosen by scoring every window of the four floors for mortar at the ends and mean lum ≈ 69), sliced door → corridor → door; a 2-px sill line in the jamb colour on the room-facing edge (no straight joint spans a 44-px passage). Before / after: `/art/board-hd-01-passages-compare.png`, close-up `/art/board-hd-01-passages-zoom.png`, screen `/art/board-hd-01-passages-1920.png`.

Owner 2026-10-11 (screenshot): "these bottom ones are separated, it seems like they don't belong to the ones above" → the circled rooms were take F (lum 80) among darker siblings and darker passages (~66). **F taken out of the rotation** ($0): `floor_base_01…04` = p2, p4, p1, p3 (F's prompt + F's palette, lum 58–66); passages still cut from p1. Capture `/art/board-hd-01-even-floors-zoom.png`.

### `board-hd-02` top wall band — `rd_pro__default` 128×24 (1×), `bypass_prompt_expansion`, no reference, 2 images

Owner 2026-10-11: "we still need to make sure it looks like a pyramid styled dungeon" → pyramid identity added to `art/BOARD-HD.md`.

| takes | prompt | cost | verdict |
|---|---|---|---|
| a, b | "A long thin horizontal strip of an ancient Egyptian pyramid tomb wall, seen straight on, filling the entire image edge to edge, no border, no background, no text. A narrow carved frieze of small hieroglyphs in shallow relief (eye of Horus, ankh, scarab, ibis birds, reeds) with faint faded teal and red paint left in the carvings, sitting on one course of rough chipped warm sandstone blocks with thin dark brown mortar joints. A thin worn gold trim line along the top edge. Warm sandstone, soft light from the top-left, calm, muted, no objects." | $0.36, balance $11.25 | Clearly Egyptian (eye of Horus, ankh, scarab, ibis, reeds), but light peach sandstone and big coloured glyphs filling the band — brighter and louder than the walls layer allows; no block course drew. a: big eye of Horus, loudest. **b: smaller glyphs, calmer — my pick.** In place: `/art/board-hd-02-top-wall-takes.png` (a top, b bottom). Dev shows b as an UNCOMMITTED preview. Possible next take: "darker weathered sandstone, faded worn glyphs". |

Owner 2026-10-11: "i would go with a bit darker and weathered take".

| takes | prompt | cost | verdict |
|---|---|---|---|
| c, d | "A long thin horizontal strip of an ancient Egyptian pyramid tomb wall deep underground, seen straight on, filling the entire image edge to edge, no border, no background, no text. A narrow carved frieze of small worn hieroglyphs in shallow relief (eye of Horus, ankh, scarab, ibis birds, reeds), weathered, chipped and partly eroded, with only faint traces of faded teal and red paint left in the carvings. Dark aged weathered sandstone in deep warm brown and dusty ochre, cracks and chips along the edges, a thin dull worn gold trim line along the top edge. Dim, low contrast, soft light from the top-left, calm, muted, no objects." | $0.36, balance $10.89 | Both lum 91 (b: 142) and now sit in the side walls' tone. **c: eye, ankh, winged scarab, ibis — clear and aged, my pick** (dev shows c, uncommitted preview). d: most weathered, flaking paint + red streaks, reads busy at room size. In place: `/art/board-hd-02-top-wall-darker.png` (c top, d bottom). |

Owner 2026-10-11: "thats cooler but can you match the color a bit more with the floors? make them lighter than the floors but the same tint" → wall palette `art/gen/candidates/hd_wall_palette.png` (18 colours, built, not a sprite): the floors' hue 26° / sat 0.35 at L 0.12–0.32 (mortar + floor tones) and L 0.36–0.60 (wall stone), plus muted teal / red / dull gold for the carvings. **Use this palette for every wall part.**

| takes | settings | prompt | cost | verdict |
|---|---|---|---|---|
| e, f | `reference_images` = take c, `input_palette` = wall palette | "The same carved Egyptian tomb wall frieze as the reference, the same glyphs and layout (eye of Horus, ankh, winged scarab, ibis bird, reeds), seen straight on, filling the entire image edge to edge, no border, no background, no text. Weathered warm brown sandstone, a few shades lighter than a dark brown tomb floor and the same warm brown tint, worn and chipped, faint faded teal and red paint traces in the carvings, a thin dull worn gold trim line along the top edge. Soft light from the top-left, calm, muted, no objects." | $0.36, balance $10.53 | e: **broken** (smeared vertical streaks, blocks). **f: floor tint, lum 89 (floors ~65)**: ankh, eye, small glyphs, a row of lotus flowers; smaller and denser glyphs than c, so a bit busier. In place: `/art/board-hd-02-top-wall-tint.png` (c top, f bottom). Dev shows f (uncommitted preview). |

Owner 2026-10-11: "i like the new take, but its too noisy. use less glyphs".

| takes | settings | prompt | cost | verdict |
|---|---|---|---|---|
| g, h | `input_palette` = wall palette, NO reference (a reference copies its glyph density) | "A long thin horizontal strip of an ancient Egyptian tomb wall, seen straight on, filling the entire image edge to edge, no border, no background, no text. Mostly plain weathered warm brown sandstone with only three small carved symbols spaced far apart: an ankh, an eye of Horus and a single lotus flower, with long stretches of plain stone between them. Faint faded teal and red paint traces only inside those carvings, a thin dull worn gold trim line along the top edge, a few shallow chips. Soft light from the top-left, calm, quiet, low contrast, no objects." | $0.36, balance $10.17 | Both: ankh · eye of Horus · lotus on three panels, calm. Lum 121 — lighter than f (89), the palest piece in the room; reads a little like a plain name plate. g: few cracks (my pick, dev shows g, uncommitted preview); h: more cracks. Rooms with a north door only show ankh + lotus (the passage hides the eye). In place: `/art/board-hd-02-top-wall-calm.png` (g top, h bottom). |

Owner 2026-10-11: "i still get the feeling that the walls and floor do not match at all" → measured: floors hue 26° L 0.24; the side / bottom walls + corners were still the LEGACY half-size pieces (hue 35° yellow ochre, 2× chunky pixels, ~80 % of the frame); top band g L 0.46 (almost double the floor). Fix: ONE wall-stone texture, every frame piece cropped from it.

| takes | settings | prompt | cost | verdict |
|---|---|---|---|---|
| stone a, b | `rd_pro__default` 128×128, `reference_images` = `floor_base_01`, `input_palette` = `hd_wall_stone_palette.png` (floor hue 26° / sat 0.35, L 0.13–0.44) | "Seen straight from above: the top of a thick ancient tomb wall made of the same rough worn sandstone as the reference floor, the same chips, worn edges, stone texture and warm brown tint, but cut into smaller rectangular blocks laid in neat staggered courses like a brick wall, thin dark brown mortar joints, a few shallow chips. Fills the entire image edge to edge, no border, no frame, no background, no text, no symbols, no objects. Evenly lit, calm, low contrast." | $0.36, balance $9.81 | **a: hue 26°, L 0.34 (one step lighter than the floor), same chipped drawing** → cropped by `scripts/board-hd-walls.mjs` into `wall_left/right/bottom_01`, `corner_*_01` and the corridors' wall bands. b: L 0.24, as dark as the floor (not used). In place: `/art/board-hd-03-wall-frame.png` (top: with band g; bottom: band cropped from the stone too, no glyphs). Left: legacy corridor transitions + gate frames (yellow blocks at passage ends). |
| band i, j (carved) | `rd_pro__default` 128×24, `reference_images` = `hd_wall_stone_a.png`, `input_palette` = `hd_wall_band_palette.png` (stone palette + muted teal / red / dull gold) | "A long thin horizontal strip of an ancient Egyptian tomb wall, seen straight on, filling the entire image edge to edge, no border, no background, no text. Made of exactly the same rough worn brown sandstone blocks, chips and dark mortar joints as the reference, with only three small hieroglyphs carved into the stone, spaced far apart: an ankh, an eye of Horus and a single lotus flower, with plain stone blocks between them. Faint faded teal and red paint traces only inside those carvings, a thin dull worn gold trim line along the top edge. Calm, low contrast, no objects." | $0.36, balance $9.45 | Owner OK'd after the wall-stone frame ("yea this looks better"). **i: hue 32°, L 0.35, lotus · ankh · eye in teal.** j: hue 26°, L 0.34, ankh · lotus · eye in faded red (first installed). **Owner: "the blue one looks really cool, lets go with top i" → i INSTALLED as `wall_top_01`.** In place: `/art/board-hd-02-top-wall-carved.png` (top i, bottom j). |
| floor big a, b | `rd_pro__default` **256×256**, `reference_images` = `floor_base_01` (p2), `input_palette` = `hd_floor_small_palette.png` (the 27 colours of p2 + p4), prompt expansion off | "Seen straight from above: the floor of an ancient sandstone tomb, exactly the same rough worn brown stone slabs, chips, faint scratches, dark mortar joints and stone size as the reference, only the stones are laid in a different arrangement. Medium and small rectangular slabs of similar size in loose staggered rows, no huge slabs. Fills the entire image edge to edge, no border, no frame, no objects, no symbols, no text. Evenly lit, calm, low contrast, dark warm brown." | $0.36, balance $9.09 | Owner: "the difference between the big tile floors and small ones is too large … remove the bigger ones … alike but just the stones ordered differently". a: the reference blown up 2× (bigger slabs, not used). **b: small even stones (≈ p1's size), lum 60 → its four 128×128 quarters = `floor_base_01…04`** (`scripts/board-hd-floors.mjs`), passages re-cut from b too. Lesson: a 256 output with a 128 reference scales the reference up; one 256 take cut into quarters = variants that only differ in arrangement. In place: `/art/board-hd-01-even-stones-zoom.png`. |
| pillar a, b | `rd_pro__default` **16×40**, `reference_images` = `hd_wall_stone_a.png`, `input_palette` = `hd_wall_band_palette.png`, prompt expansion off | "A single narrow square ancient Egyptian tomb pillar seen straight on from the front, filling the entire image edge to edge, no background, no border, no text. Made of exactly the same rough worn brown sandstone, chips and dark mortar lines as the reference. At the top a small carved lotus flower capital with faint faded teal paint and a thin dull worn gold band under it, a plain stone shaft in the middle, at the bottom a simple square stepped stone base. Calm, low contrast, lit softly from the top left." | $0.36, balance $8.73 | Owner: "i dont mind either one" (corners or gates) → corners first. a and b nearly identical; **a → top corners = rows 0–23 (lotus capital, teal + gold), bottom corners = rows 24–39 (stepped base)** (`scripts/board-hd-walls.mjs`). In place: `/art/board-hd-03-lotus-corners.png`, `-1280.png`. **REJECTED by the owner:** "the bottom and top part of the pillar are split on the bottom and top part of the wall" — down a side wall it read as a capital, 120 px of wall, then a base: one pillar torn in two. Corners back to the plain wall stone. |


| takes | settings | prompt | cost | verdict |
|---|---|---|---|---|



| Take | Size / refs | Prompt | Cost | Result |
| --- | --- | --- | --- | --- |


**2026-10-12 — band i ledge:** the owner asked to remove the "yellow bar" over the top gate = the band's gold trim row from the prompt above. `scripts/board-hd-band-ledge.mjs` recolours that row (+ the shade row under it) to the corners' stone ledge tones; carvings untouched; no new take ($0).

## Batch 17 — rune stones (barrier-05, owner 2026-10-14: "since this is an item i want to use RD for this just like you did with the other items")

Settings as batch 16 (skill §17): `rd_pro__default` 48×48, expansion ON, detail cap + framing ending, white flood-filled locally, installed untouched via `scripts/rd-icons.mjs`. **One master stone** (the Shortcut Rune, no reference); after the owner picks it, the Vault Rune, Bone Rune and Null Shard are generated with the picked take as `reference_images` + its seed, changing only the glyph and glow words (the key-family recipe). Shape chosen against the row: a tall rough standing stone, unlike the recall stone (oval pendant), swap stone (disc), tracking rune (square tablet), random teleport (purple faceted gem) and the keys; dark neutral basalt so the colour comes only from the barrier's glyph.

| # | item | prompt | seed | cost | verdict |
|---|---|---|---|---|---|
| 1 | Shortcut Rune `rune:shortcut` (master) | "a rune stone: a tall narrow standing stone of dark charcoal basalt, slightly tilted, rough chipped edges and a broken pointed top, a heavier base with one chunk missing, matte grey stone planes with a few dark cracks, a glyph carved deep into its front face and glowing violet from inside: an oval ring pierced by a four-point star with a small round hub, violet light filling the carved grooves, a faint violet glint on the nearby stone edges, three-quarter view" + cap + framing | 6401 | $0.18, balance $0.45 | take 1: dark rounded-top standing stone with cracks, a violet ring glyph on its face — reads as a rune stone and stands apart from the row; weakest: the top came out rounded (a little gravestone-like) and the glyph is a ring with an eye-like centre rather than the knot's star. Sheet `/art/icons-rune-master-take1.png`; waiting for the owner |
| 2 | Vault Rune `rune:vault` | "the same rune stone: a tall narrow standing stone of dark charcoal basalt, slightly tilted, rough chipped edges and a broken top, a heavier base with one chunk missing, matte grey stone planes with a few dark cracks, a glyph carved deep into its front face and glowing warm amber from inside: an almond-shaped eye with a round iris and a slit pupil, amber light filling the carved grooves, a faint amber glint on the nearby stone edges, three-quarter view" + cap + framing; `reference_images` = Shortcut take 1 (35-colour indexed PNG, pixel-identical) | 6401 | $0.18, balance $0.27 | take 1: the same standing stone (a touch broader, its cracks redrawn) with an amber eye glyph — the family holds. Sheet `/art/icons-rune-vault-take1.png` (beside the master, the Oracle Eye and Clairvoyance); waiting for the owner |

Master **APPROVED** 2026-10-14 (owner: "i actually really like that master stone in take one") → installed as `ui_item_rune_shortcut_01` (`scripts/rd-icons.mjs`, white → transparent only).

Vault Rune take 1 **APPROVED** 2026-10-14 (owner: "the other ones look fantastic") → installed as `ui_item_rune_vault_01`. Owner topped up the balance and OK'd both remaining runes.

| # | item | prompt | seed | cost | verdict |
|---|---|---|---|---|---|
| 3 | Bone Rune `rune:bone` | "the same rune stone … a glyph carved deep into its front face and glowing cold pale silver-grey from inside: two crossed thigh bones forming an X, each bone with rounded knobbed ends, pale bone-white light filling the carved grooves, a faint cold grey glint on the nearby stone edges, three-quarter view" + cap + framing; reference = Shortcut take 1 | 6401 | $0.18, balance $10.09 | take 1: the same stone, pale crossed bones (the crypt barrier's femurs) — strong, matches the family |
| 4 | Null Shard `null-shard` | "a shard broken off the same rune stone: a jagged splinter … a carved glyph on its face split in half by the break, the glyph hollow and dead, a cold pale white-blue light leaking out of the crack" + cap + framing; reference = Shortcut take 1 | 6401 | $0.18, balance $9.91 | take 1: two dark obsidian spikes, no glyph, no light — does not read as a piece of the rune stone. Retake |
| 4 take 2 | Null Shard | "one single broken-off chunk of the same rune stone: a wedge-shaped piece of dark charcoal basalt with a jagged fractured top edge where it snapped off, tilted, rough chipped weathered sides, on its front face half of a carved round glyph cut off by the break, the carved grooves glowing cold icy white-blue from inside, thin cracks of the same icy light running into the stone, a faint icy glint on the broken edge, three-quarter view" + cap + framing; reference = Shortcut take 1 | 6401 | $0.18, balance $9.73 | take 2: a squat broken chunk of the same basalt, icy white-blue light cracking through it and frosting the break — reads as a shattered rune stone (no half glyph). My pick. Sheets `/art/icons-runes-family.png`, `/art/icons-null-shard-takes.png`; waiting for the owner |

Bone Rune take 1 and Null Shard take 2 **APPROVED** 2026-10-14 (owner: "oh i like the retake, all runes look good!") → installed as `ui_item_rune_bone_01`, `ui_item_null_shard_01`. The key family (bronze / iron / steel / bone) and the lockpick set are retired from `PICKED`; their takes stay in candidates. Hotbar row: `/art/runes-hotbar-row.png`.

## Batch 18 — special room icons in place of the modal title (owner 2026-10-16: "instead of having the titles like joker room or anvils room, change it with an icon, like a smithing anvil and jesters hat")

Settings as batch 16 (skill §17): `rd_pro__default` 48×48, expansion ON, detail cap + framing ending, no reference, white flood-filled locally (`scripts/rd-icons.mjs`, `ui_room_*`). Shown at 2× (96 px) in place of the title plaque (`RoomContent.icon`).

| # | room | prompt | cost | verdict |
|---|---|---|---|---|
| 1 | Smith's Anvil `ui_room_anvil_01` | "a blacksmith's anvil in three-quarter view: a heavy dark iron anvil with a long tapered horn pointing left, a flat polished steel face with a bright highlight along its top edge, a narrow waist on a wide stepped base, a small smithing hammer with a wooden handle resting diagonally across the face, one glowing orange-hot spot on the face" + cap + framing | $0.18 | take 1 **APPROVED** 2026-10-16 (owner: "the anvil looks sick") |
| 2 | Joker's Room `ui_room_joker_01` | "a jester's hat in three-quarter view: a soft cloth cap with three floppy drooping points, the panels alternating deep purple and emerald green, a gold-trimmed band around the brim, a small round brass bell hanging from each point tip, soft folds with dark inner shadows, the right point curling down" + cap + framing | $0.18 | take 1 **APPROVED** 2026-10-16 (owner: "looks good!") |
| 3 | Cursed Shrine `ui_room_shrine_01` | "a small cursed stone shrine in three-quarter view: a squat weathered dark grey stone pedestal with a carved horned skull idol on top, two short black candles with sickly green flames on either side of the skull, faint glowing red runes cut into the pedestal's front, cracks and a little moss at the base" + cap + framing | $0.18 | take 1 **APPROVED** 2026-10-16 (owner: "that shrine is sexy") |
| 4 | Blood Altar `ui_room_altar_01` | "a blood altar in three-quarter view: a low rectangular sandstone altar slab on a thick carved base, a shallow basin cut into its top filled with glossy crimson blood, blood spilling over the front edge in two thin streams, a curved bronze ceremonial dagger lying across the slab, dark red runes carved along the front" + cap + framing | $0.18 | take 1 **APPROVED** 2026-10-16 (owner: "i like it alot"); the dagger did not render |
| 5 | Mimic `ui_room_mimic_01` | "a mimic treasure chest in three-quarter view: a sturdy wooden chest with dark iron bands and a brass lock plate, its lid gaping open like a mouth with rows of sharp yellowed teeth along both edges, a long red tongue lolling over the front, two small glowing yellow eyes under the rim of the lid" + cap + framing | $0.18 | take 1 **APPROVED** 2026-10-17 (owner: "art looks nice too") |

## Batch 19 — special-room board sprites in the Board HD style (owner 2026-10-17: `room-types-17` folded into `board-hd-06`, "fold them together is the way to go")

Settings: `rd_pro__default` at the primary slot's size (48 × 40, 1× density, `art/BOARD-HD.md` content layer), expansion ON, detail cap + framing ending, no reference. RD output untouched (white → transparent only). One take at a time, shown in a real room.

| # | room | prompt | cost | verdict |
|---|---|---|---|---|
| 1 | Smith's Anvil `content_anvil_01` | "a blacksmith's anvil standing on a dungeon floor, seen in three-quarter view from slightly above: a heavy dark iron anvil with a long tapered horn pointing left, a flat steel face with a soft highlight along its top edge, a narrow waist on a squat square base of worn sandstone block, a small smithing hammer resting across the face, one dull orange-hot glow on the face, a few scattered metal scraps at the foot" + cap + framing | $0.18 | take 1 (`art/gen/candidates/content_anvil-take1.png`) **not shown**: fills the whole canvas, the hammer and the anvil's right end are cut off at the edges (expansion ignores "small margin" at 48 × 40). Next take: stronger margin wording ("small anvil in the middle, wide empty white border on every side"), maybe expansion off — needs the owner's OK |
| 2 | Smith's Anvil `content_anvil_01` | "a small blacksmith's anvil in the middle of the image with a wide empty white border on every side, seen in three-quarter view from slightly above: a heavy dark iron anvil with a long tapered horn pointing left, a flat steel face with a soft highlight along its top edge, a narrow waist on a squat square base of worn sandstone, a small smithing hammer lying flat on the face, one dull orange-hot glow on the face; the whole anvil and hammer well inside the frame, nothing touching the edges" + cap + "plain white background", **expansion OFF** | $0.18 | take 2 (`art/gen/candidates/content_anvil-take2.png`): fits with margins; the hammer did not render. Installed for review as `content_anvil_01` (white → transparent only); captures `/art/anvil-board-take2-{zoom,1280,1920,8x}.png`. Fails the old kit `content-check` (34 colours, darks, saturated glow) — superseded by `art/BOARD-HD.md`. **Awaiting the owner.** |
| 3 | Smith's Anvil, fit into the room (owner: "send both the room and the anvil to retro diffusion and ask to combine them whilst keeping the room design integrity") | **inpainting** ($0.18) on the 160 × 160 room render with take 2 in place (`/tmp` crop of `/preview?scene=walk&room=sewers-4-5`, hero walked out), mask = the anvil + a floor margin (x 46–113, y 24–83), soft inpaint ON; prompt "the dark iron blacksmith's anvil on its block stands naturally on the sandstone tomb floor as part of the room: a soft dark contact shadow under the block on the floor stones, the block sitting into the floor, the anvil lit softly from the top-left like the walls, warm dusty tones matching the floor and walls, keep the anvil's shape, horn and orange-hot spot" | $0.18 | **FAILED**: the mask was ignored — the whole image repainted as a realistic perspective corridor with the anvil on a stump (20 872 px outside the mask changed). `art/gen/candidates/room_anvil_inpaint-take1.png` (the public before/after capture was removed: it only confused). Not retried without the owner's OK |
| 4 | Smith's Anvil, owner-asked edit ("can you adjust the anvil slightly yourself? … the big gray boulder … just does not fit. maybe remove it and put the anvil directly on the floor") | — (`scripts/content-anvil.mjs` on take 2: anvil kept pixel for pixel down to its foot, block removed, foot closed by a 1-px dark line, see-through floor shadow ~35 %; 48 × 30) | $0 | installed as `content_anvil_01`; captures `/art/anvil-board-v3-{zoom,1280,10x}.png`. Owner: "already much better" → row 5 |
| 5 | Smith's Anvil on a slab (owner: "give the anvil something to stand on, like a square slab that sits on the floor") | — (`scripts/content-anvil.mjs`: row 4 plus a low square stone slab in the wall stones' browns, 2-px outline and edges so it survives the board's half-size draw, speckle, one crack, chipped corner, darker foot patch, floor shadow under the slab; 48 × 38) | $0 | installed as `content_anvil_01`; captures `/art/anvil-board-v4-{zoom,1280,1920,10x}.png`. **APPROVED** (owner: "ooh thats nice, good job!") |
| 6 | Smith's tools (owner: "can you add like a hammer and smiths tools in the room") | — (`scripts/content-anvil.mjs` text maps: a hammer lying on the slab in front of the foot; `content_anvil_tools_01` 20 × 20 on the right lane, a quench bucket with open tongs in it) | $0 | **REJECTED** (owner: "not fitting at all … the anvil and items are nice res and detailed and then the items are pixelated random stuff"); removed, captures deleted. Props come from RD next (ticket `room-types-17`) |
| 7 | Smith's room: tool rack `content_toolrack_01` (owner OK for the RD dressing round: "yes go ahead") | "a small blacksmith's tool rack in the middle of the image with an empty white border on every side, seen in three-quarter view from slightly above: a sturdy dark wooden frame standing on two short feet, a crossbar with iron pegs, hanging from the pegs a pair of long iron tongs, a heavy smithing hammer with a wooden handle, a flat iron file and a short chisel, worn wood with dark knots; the whole rack well inside the frame, nothing touching the edges, clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, plain white background" — 32 × 36, expansion OFF | $0.18 | take 1 (`art/gen/candidates/content_toolrack-take1.png`) **not shown**: cropped at every edge, unreadable at 32 px |
| 8 | Smith's room: tool rack `content_toolrack_01` | "a small blacksmith's tool rack in the middle of the image with a wide empty white border on every side, seen in three-quarter view from slightly above: a simple dark wooden frame of two posts and one crossbar standing on the floor, from the crossbar hang three tools: a pair of long iron tongs, a heavy smithing hammer with a wooden handle, and a flat iron file; worn wood; the whole rack well inside the frame, nothing touching the edges, clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, plain white background" — **48 × 48**, expansion OFF | $0.18 | take 2: clean. Installed as `content_toolrack_01` (white → transparent + trim, 38 × 39, `scripts/content-props.mjs`) on the `backRight` decor slot. **REJECTED** (owner: "waay to big and out of proportion, its bigger than the … character"; 38 × 39 against the hero's ~40 px) |
| 9 | Smith's room: tool rack, smaller | "a very small low blacksmith's tool rack, only half the height of the image, centred, with a very wide empty white border on every side, … two short posts and one crossbar, from the crossbar hang a pair of iron tongs and a smithing hammer with a wooden handle; the rack small in the middle, lots of empty white space around it, nothing near the edges, clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, plain white background" — 48 × 48, expansion OFF | $0.18 | take 3 **not shown**: still ~36 px — RD ignores size wording, **the canvas size is the size control** |
| 10 | Smith's room: tool rack on a 32-px canvas | "a small blacksmith's tool rack centred with a wide empty white border on every side, seen in three-quarter view from slightly above: a simple dark wooden frame of two short posts and one crossbar, from the crossbar hang a pair of iron tongs and a smithing hammer with a wooden handle; nothing near the edges, clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, plain white background" — **32 × 32**, expansion OFF | $0.18 | take 4: 28 × 30, below the hero's chest. Installed as `content_toolrack_01` on `backRight` (now contact y 56, ≤ 32 px tall, against the wall); capture `/art/smith-room-rack-zoom.png` (hero in the room). APPROVED for size (owner: "ok thats better"), then **REMOVED** with the cooler (owner: "it really does not fit. just keep the anvil") |
| 11 | Smith's room: forge cooler `content_cooler_01` (owner: "now also add a forge cooler") | "a small blacksmith's forge cooler centred with a wide empty white border on every side, seen in three-quarter view from slightly above: a low rectangular quench trough of dark wooden planks bound with two iron bands, filled to the brim with dark blue-grey water, a little white steam rising from the water, a pair of iron tongs resting across one end; nothing near the edges, clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, plain white background" — **36 × 28**, expansion OFF | $0.18 | take 1: installed as `content_cooler_01` (34 × 28; background = the take's own corner colour ±6, so the near-white steam stays) on `backLeft`; **REMOVED** with the tool rack (owner: "ok nah get rid of both, it really does not fit. just keep the anvil"); captures deleted |
| 12 | Joker's Room `content_joker_01` (by a duplicate run, stopped) | the jester's hat of the approved modal icon, 48 × 40, expansion OFF | $0.18 | take 1 (`art/gen/candidates/content_joker-take1.png`) **not shown**: 44 × 34, hero-sized, and hides the slab |
| 13 | Joker's Room `content_joker_01` | "a small jester's hat centred with a wide empty white border on every side, seen in three-quarter view from slightly above, sitting upright: a soft cloth cap with three floppy drooping points, the panels alternating deep purple and emerald green, a gold-trimmed band around the brim, a small round brass bell at each point tip; nothing near the edges, clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, plain white background" — **32 × 28**, expansion OFF | $0.18 | take 2: 32 × 24 hat on the shared slab (`scripts/content-joker.mjs`, background = its own corner colour within 90, for the near-white outline specks), 48 × 36; **REPLACED** (owner: "instead of just the hat show a full jester which looks a bit evil") |
| 14 | Joker's Room: a full evil jester `content_joker_01` | "a small sinister court jester standing centred …, full body, … purple and emerald green diamond-patterned jester costume, a three-pointed jester hat with brass bells, a pale white face with a wide sly evil grin and narrow glowing yellow eyes, long pointed curled shoes, one hand holding a jester's sceptre with a small grinning skull on top; …, clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, plain white background" — 32 × 40, expansion OFF | $0.18 | take 1 (`art/gen/candidates/content_jester-take1.png`) **not shown**: cropped (legs, sceptre) |
| 15 | Joker's Room: a full evil jester `content_joker_01` | "a small sinister court jester, full body from hat to shoes, standing in the middle of the image with a wide empty white border on every side, seen in three-quarter view: a thin hunched figure in a purple and emerald green jester costume, a three-pointed jester hat with brass bells, a pale white face with a wide sly evil grin and narrow yellow eyes, pointed curled shoes, holding a short jester's stick with a small skull on top close to his body; the whole figure well inside the frame, feet clearly visible, nothing touching the edges, clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering, plain white background" — **40 × 48** (the enemy slot), expansion OFF | $0.18 | take 2: installed as `content_joker_01` (36 × 43, `scripts/content-props.mjs`, tol 90 + 1-px pockets for outline specks) on the enemy slot as a standing figure (`SPECIAL_FIGURES`), no slab; capture `/art/joker-board-zoom.png` (`scripts/room-shot.ts`). **APPROVED** (owner: "yea that is nice, make him animate a bit tho") → row 16 |
| 16 | Joker's Room: the jester's idle `content_joker_f00…f07` (owner: "make him animate a bit") | `rd_advanced_animation__idle`, input = `content_joker_01` padded to 56 × 56, prompt "sinister jester idle: slight weight shifting, the hat's bells swaying, a sly head tilt", 8 frames, sprite sheet | $0.14 | take 1: 4 × 2 sheet, sliced to a shared 36 × 43 box (`scripts/content-props.mjs` SHEETS), 8 fps on the enemy slot; frames `/art/joker-idle-frames.png`. **APPROVED** (owner: "it looks good") (a stopped duplicate run also spent $0.18 on a shrine take that was never saved) |
| 17 | Cursed Shrine `content_shrine_01` | the approved icon's description (squat stone pedestal, horned skull idol, two black candles with green flames, red runes, moss) + "centred with a wide empty white border" — 32 × 36, expansion OFF | $0.18 | take 1 **not shown**: a tall mossy block, no runes — off the icon |
| 18 | Cursed Shrine | "a small cursed shrine centred …: a low wide rectangular dark grey stone altar block, a large pale horned ox skull resting on top in the middle, a short black candle with a sickly green flame on each side of the skull, red runes carved into the block's front face, patches of green moss on the stone; nothing near the edges, …" — 40 × 32 | $0.18 | take 2 **not shown**: cropped at both sides |
| 19 | Cursed Shrine | as row 18 + "the whole shrine small and well inside the frame, nothing touching the edges" — 40 × 36 | $0.18 | take 3 **not shown**: cropped at the top and sides |
| 20 | Cursed Shrine | row 19's prompt — **48 × 40** (the anvil's canvas) | $0.18 | take 4: matches the icon (candles, skull, runes, moss); 40 × 38 on the primary slot (`scripts/content-props.mjs`); capture `/art/shrine-v6-room.png`. **REJECTED** (owner: "it looks good, but it does not look like it belongs to the room at all": cool grey stone, its own palette). Lesson: rd_pro crops objects on canvases under 48 px wide; use 48 × 40 for a room's main object |
| 21 | Cursed Shrine in the room's stone | "a small cursed shrine in the middle of the image with a wide empty white border on every side, seen in three-quarter view from slightly above: a low wide altar block carved from the same warm sandy-brown tomb sandstone as the reference walls, worn blocks with dark mortar lines, a pale horned ox skull resting on top in the middle, a short black candle with a sickly green flame on each side of the skull, dull red runes carved into the block's front; the whole shrine small and well inside the frame, nothing touching the edges, same muted earthy colours and lighting as the reference, clean readable shapes, 3-4 tones per material, dark outline, no fine stripes or dithering, plain white background" — 48 × 40, expansion OFF, **`reference_images` = the room's top-left wall corner (64 × 64 from `scripts/room-shot.ts` at 1×), `input_palette` = 6 room stone tones + bone ×3 + candle black + green ×2 + rune red ×2** | $0.18 | take 5: sandstone like the walls. The background came out as the palette's bone tone (no white in the palette), removed by an edge flood only (pockets off, so the enclosed bone stays); 44 × 40 on the primary slot; capture `/art/shrine-v6-room.png`. Owner: "thats better but the way it looks on the floor is a bit weird" — angled 3/4 view against a straight-on room, lit base, no shadow, weak left outline (ideas A–D agreed). Recipe for every room object from here: the wall reference + room palette (add white to the palette next time) |
| 22 | Cursed Shrine, front-on (owner OK for ideas A + C + D) | "a small cursed shrine in the middle of the image with a wide empty white border on every side, seen from the front and slightly above like a top-down RPG, front face flat and square to the viewer, no side face visible, symmetrical: a low wide rectangular altar block of dark weathered brown tomb sandstone like the reference walls, a pale bone-white horned ox skull resting on top in the middle, a short black candle with a sickly green flame on each side of the skull, dull red runes carved into the front face; bold dark outline all around the whole shrine; the whole shrine small and well inside the frame with empty space above the horns and flames, nothing touching the edges, clean readable shapes, 3-4 tones per material, no fine stripes or dithering, plain white background" — **48 × 48**, expansion OFF, reference = the room's wall corner, palette = white + 8 darker room stone tones + pale bone ×3 + candle black + green ×2 + red ×2 | $0.18 | take 6: front-on, symmetric, bold outline, a pale skull that stands out; 38 × 36 on the primary slot, plus the board-drawn pixel floor shadow (idea B, `GROUND_SHADOW` / `groundShadow` in roomKit). Captures `/art/shrine-v6-{room,closeup}.png`. **APPROVED** (owner: "thats so good!") |
| 23 | Smith's Anvil, front-on (owner: "do the same as with the shrine") | row 22's recipe for an anvil: front-on, "a dark iron anvil standing on a low square base block of the same stone as the reference wall", bold dark outline, small and well inside the frame, plain white background; wall reference + room/iron/hot-spot palette with white — 48 × 48 | $0.18 | take 3 **not shown**: the hot spot came out as a brown patch and the base looked like wood |
| 24 | Smith's Anvil, front-on | row 23 again | $0.18 | take 4: iron anvil on a block of the room's stone; installed as `content_anvil_02` 36 × 32, board shadow; owner: "the stone the anvil is sitting on is too high" → replaced by take 6 |
| 25 | Smith's Anvil, low slab (owner: base "too high") | row 23 with "a very thin flat stone slab barely raised above the floor, only a few pixels tall" | $0.18 | take 5 **not shown**: drew the anvil on a big square tile seen from above |
| 26 | Smith's Anvil, short plinth | row 23 with "its feet resting on a short low stone plinth: one single row of dark brown stone bricks, only half as tall as the anvil and only slightly wider than the anvil's feet, white background visible on both sides" | $0.18 | take 6: the stone starts at the anvil's waist and the anvil is the main subject; `content_anvil_02` 40 × 35 (tol 30, pocket 4), board shadow; owner: "its even higher now" → plinth cut short by hand (owner's call, no more credits): `content_anvil_03` 40 × 30, `scripts/content-anvil-short.mjs` |
| 27 | Smith's Anvil, image_edit of take 6 | RD `image_edit`: "make the stone base under the anvil much shorter: a thin flat stone slab only 3 pixels tall directly under the anvil's feet, no stone behind the anvil; keep the anvil exactly the same" | $0.18 | take 7 **not shown**: only ~4 px shorter, stone still behind the waist |
| 28 | Smith's Anvil, image_edit of take 7 | RD `image_edit`: "remove all the stone behind the anvil's waist; … very thin flat stone slab, only 3 pixels tall, visible only below the feet" | $0.18 | take 8 **not shown**: practically unchanged (greyer stone) — RD edits don't shrink the plinth |
| 29 | Smith's Anvil, long (owner: "lengthier and a bit wider") | take 4's prompt with "long and much wider than tall, with a long tapering horn … a low wide base" — **72 × 48** | $0.18 | take 9 **not shown**: long, but with no stone slab (brown only between the legs) and an oversized hot spot. Take 4 was lengthened by hand instead (`content_anvil_03` 52 × 28) |
| 30 | Smith's Anvil on a slab, from the v10 anvil (owner-approved prompt) | "a long blacksmith's anvil … the same heavy dark grey iron anvil as in the input image … stands on a thin flat slab of dark brown stone like the reference tomb walls, a little wider than the anvil, no taller than the anvil's feet …"; `input_image` = content_anvil_04 on white (64 × 40, anvil at y 6), strength 0.35, reference = the empty Smith's room (96 × 96 crop), room palette | $0.18 | take 10 **not used**: the anvil is kept exactly, but the slab starts at the anvil's waist again (~15 px tall), runs to the canvas edges, and reads as a smooth brown plank with a dark patch rather than stone blocks |
| 31 | Smith's Anvil on a slab, anvil placed low | row 30's prompt and settings; `input_image` 62 × 32 with the anvil's feet 4 px above the bottom and 6 px white on each side | $0.18 | take 11 **not used** (the stoneless `content_anvil_04` with the `SHADOW_FOOT` shadow was **APPROVED** instead, owner: "yea this is good"): the slab still starts at the anvil's waist, the outline breaks up into specks along the top, and the edges are ragged. RD draws the slab waist-high however much room it is given |
| 32 | Cursed Shrine candle flames (owner: "animate the shrine a bit like the flames") | `rd_advanced_animation__subtle_motion`, input = `content_shrine_01` padded to 56 × 56, prompt "cursed shrine idle: the two sickly green candle flames flicker and sway gently, a faint green glow pulsing around each flame; the stone altar block, the ox skull, the candles and the red runes stay perfectly still and unchanged", 8 frames, sprite sheet (owner OK'd) | $0.25 | take 1: same outline as the still in every frame; between frames only 9–20 px change, all at the two flames. Installed as `content_shrine_f00…f07` (38 × 36, 8 fps, `SHRINE_FRAMES`). Frames: `/art/shrine-flames-frames.png`. **APPROVED** (owner: "that is so sick!") |
| 33 | Blood Altar (owner OK'd the prompt) | "a small blood altar in the middle of the image with a wide empty white border on every side, seen from the front and slightly above like a top-down RPG, front face flat and square to the viewer, no side face visible, symmetrical: a low wide rectangular altar block of dark weathered brown tomb sandstone like the reference walls, a shallow basin in its top filled with glossy dark crimson blood, two thin streams of blood running down the middle of the front face, a curved bronze ceremonial dagger lying across the top beside the basin; bold dark outline all around …" — 48 × 48, expansion off, reference = the empty Smith's room (96 × 96 crop), palette = white + 8 room stones + 4 blood reds + 3 bronze + black | $0.18 | take 1 **not shown**: a tall square crate in the floor's own brown, basin seen from above, no outline along the top, an unrequested gold skull, no dagger, one stream |
| 34 | Blood Altar, low and wide (owner OK'd) | "a small low blood altar … only the front face and a thin top edge visible … twice as wide as it is tall … darker than the reference floor; a thin pool of glossy dark crimson blood on its top edge, two thin streams of blood running down the middle of the front face, a curved bronze ceremonial dagger lying flat on the top edge; no skull, no bones, no runes; bold dark outline all around …" — **48 × 40**, otherwise as row 33 | $0.18 | take 2 **not shown**: a plain brown block filling the whole canvas (no white border), a big dagger on top, and no blood at all |
| 35 | Blood Altar, with the shrine as a reference (owner OK'd) | row 34's prompt — **48 × 48**, references = the room's 64 × 64 wall corner (as for the shrine) + the approved shrine take 6 on white | $0.18 | take 3: a white border and a bold outline all round; a stone altar with top slab, body and foot in the room's tones, a bronze dagger on top, blood running from the top down the front (one stream, not two). Installed as `content_altar_01`, 40 × 34, board shadow. Captures `/art/altar-v1-{room,closeup}.png`. **APPROVED** (owner: "ok yea thats actually cool") |
