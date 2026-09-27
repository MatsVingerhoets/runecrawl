# Board tileset — generation prompts (Retro Diffusion)

Owner generates, Claude packs. Every tile below has a row in `art/manifest.json`; the file name is
what `npm run art:build` looks for under `art/gen/`.

## Workflow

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

Sizes are native pixels. "Tile X" / "Tile Y" = the app's seamless-tiling toggle for that axis.
"Cut-out" = generate on a transparent background (remove background). Style names refer to the
app's style presets (Tileset / Texture for surfaces, Top Down Asset or Item for props); if a preset
is missing use the closest one.

## Batch 1 — structure (recoloured per theme by the script)

| file | size | style | tiling | prompt (after the house style) |
|---|---|---|---|---|
| `floor.png` | 64×64 | Texture / Tileset | Tile X+Y | worn grey stone dungeon floor, large flagstones with thin dark mortar lines, a few cracks and small pebbles, subtle dirt, even lighting, seamless |
| `floor_b.png` (optional) | 64×64 | Texture / Tileset | Tile X+Y | same as floor.png with a different seed: a drain grate in one corner, a bone fragment, slightly more cracks |
| `wall_h.png` | 32×32 | Texture / Tileset | Tile X | top-down thick stone brick dungeon wall segment seen from above, rows of grey bricks with dark mortar, lit from the top, a darker band along the bottom edge as the wall face, seamless left-right |
| `wall_v.png` (optional) | 32×32 | Texture / Tileset | Tile Y | the same wall running top to bottom, seamless up-down (skip it: the script rotates wall_h if missing) |
| `arch_h.png` | 48×32 | Top Down Asset | none, cut-out | stone archway doorway in a thick wall seen from above, dark opening in the middle, keystone at the top, grey bricks framing it |
| `arch_v.png` (optional) | 32×48 | Top Down Asset | none, cut-out | the same archway rotated for a wall running top to bottom (skip it: the script rotates arch_h) |

## Batch 2 — doors, chests, start, gravestone (shared colour props, cut-out)

| file | size | style | prompt |
|---|---|---|---|
| `door_closed.png` | 32×32 | Top Down Asset | heavy closed wooden dungeon door with iron bands and a large keyhole, seen from the front, dark oak, small rivets |
| `door_open.png` | 32×32 | Top Down Asset | the same wooden door swung open, dark doorway visible behind it |
| `chest_closed.png` | 32×32 | Item | closed wooden treasure chest with gold trim and an iron lock, three-quarter view, RuneScape style |
| `chest_open.png` | 32×32 | Item | the same treasure chest open and empty, lid up, dark interior |
| `chest_mimic.png` | 32×32 | Item | the same treasure chest as a mimic: lid half open with sharp teeth and a red tongue, one eye |
| `win_chest_closed.png` | 64×64 | Item | ornate golden treasure chest with purple gems and glowing edges, closed, prize chest |
| `win_chest_open.png` | 64×64 | Item | the same golden chest wide open, overflowing with gold coins and gems, glowing |
| `stairs.png` | 32×32 | Top Down Asset | stone stairs descending into darkness seen from above, dungeon entrance |
| `gravestone.png` | 32×32 | Item | small grey stone gravestone with a cross, cracked, tiny grass tufts at the base, RuneScape gravestone |

## Batch 3 — markers and item icons (32×32, cut-out, style Item)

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

## Later batches (other tickets)

- `board-plates-and-bosses`: three background plates (roof + frame + alcove) and the three raid
  bosses (image-to-image from the OSRS Wiki render).
- `cell-task-illustrations`: one 48×48 boss/monster per task, image-to-image from the wiki render.
- `team-tokens-pixellab`: character roster in PixelLab, not here.
