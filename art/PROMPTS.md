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
| `wall_bricks.png` ✅ | 32×16 → ×2 | `rd_tile__single_tile` | — | **done (seed 11, take 1):** top surface of a thick dungeon wall, a horizontal band of large grey stone blocks with dark mortar joints, three blocks across — the script derives `wall_face` from it (darkened, shadow at the foot) |
| `wall_v.png` (optional) | 32×64 | `rd_tile__single_tile` | — | the same wall running top to bottom (skip it: the script rotates wall_h if missing) |
| `arch_h.png` | 48×32 | `rd_tile__tile_object` | cut-out | stone archway doorway in a thick wall seen from above, dark opening in the middle, keystone at the top, grey bricks framing it |
| `arch_v.png` (optional) | 32×48 | `rd_tile__tile_object` | cut-out | the same archway rotated for a wall running top to bottom (skip it: the script rotates arch_h) |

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

## Batch 5 — worn variants for room variation (recoloured per theme, seed as the base tile)

Same style/size as the base structural tiles: `rd_tile__single_tile`, authored at half size
(`scale: 2`). The renderer swaps a few tiles per room for these (see `PixiBoard.tsx`:
`FLOOR_VARIANTS`, `FACE_VARIANTS`, `CAP_VARIANTS`). **The files currently in `art/gen/` are
code-scribbled placeholders made from the base tiles (scripted crack/hole/rubble pixels) — overwrite
them with real generations.** ≈ $0.025 each → ~$0.15 for the set, ~$0.30 with one retake each.

| file | size | seed | prompt (after the house style) |
|---|---|---|---|
| `floor_crack.png` | 32×32 → ×2 | 7 | the same dungeon floor of worn flagstones with a long jagged crack running across it and a few chipped edges, seen from directly above |
| `floor_rubble.png` | 32×32 → ×2 | 7 | the same dungeon floor with scattered small stone chips and pebbles and one broken slab |
| `floor_drain.png` | 32×32 → ×2 | 7 | the same dungeon floor with a round iron drain grate set into the centre |
| `wall_bricks_crack.png` | 32×16 → ×2 | 11 | the same band of large grey stone blocks with dark mortar, one block split by a jagged crack |
| `wall_bricks_hole.png` | 32×16 → ×2 | 11 | the same band of stone blocks with one block missing, a dark hole in its place |
| `wall_h_crack.png` | 32×16 → ×2 | 11 | the same smooth flat stone wall top with a thin crack running across it |

## Later batches (other tickets)

- `board-plates-and-bosses`: three background plates (roof + frame + alcove) and the three raid
  bosses (image-to-image from the OSRS Wiki render).
- `cell-task-illustrations`: one 48×48 boss/monster per task, image-to-image from the wiki render.
- `team-tokens-pixellab`: character roster in PixelLab, not here.
