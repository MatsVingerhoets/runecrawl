# Content kit — visual specification (Epic: Egyptian Tomb Content Asset Integration)

> **Owner 2026-10-17: all content sprites made with this kit need work.** They are stand-ins until the Board HD redesign
> (`art/BOARD-HD.md`, ticket `board-hd-06`) regenerates them as detailed RD artwork, like the floor and the items;
> room rubble (`board-hd-05`) and floors (`board-hd-10`) are redone in the same round.
> 2026-10-29 (board-hd-09): the half-size stand-ins replaced by HD art are gone — `content_chest_01` /
> `content_chest_open_01` (now `content_chest_05` / `content_chest_open_06`) and `content_entrance_01` (now the rope in
> its sunlight shaft, `ambience_entrance_rope`), with their scripts.

> Ticket `content-kit-01`. Binding for every sprite that is placed INSIDE a room or corridor:
> entrance, chest, keys, rewards, enemies, interactables, markers. The **approved room kit
> (`art/ROOM-KIT.md`, `floor_base_01`, `wall_*_01`, corners, doors, corridors) is the source of
> truth** — a content sprite is judged by how little it stands out from those parts, not on its own.
> Every later `content-kit` ticket refers back here. Check a sprite with
> `node scripts/content-check.mjs art/gen/<name>.png` before it goes anywhere near the board.

## Why this exists

The first content stand-ins (`stairs`, `chest_closed`, `chest_open`, `gravestone`, the 32px
marker batch) were generated before the kit and look imported once they sit on the sandstone
floor. Measured against the kit (`scripts/content-check.mjs`, 2026-09-28):

| | kit parts (floor, walls, corridor, rubble) | old stand-ins (stairs, chests, gravestone) |
|---|---|---|
| pixel density | authored ½, shown ×2 (one art pixel = 2×2 screen px) | authored at 1× (twice as fine as the room) |
| colours per piece | 5 – 12 | 24 – 29 |
| luminance range | 33 – 110, mean ≈ 84 | 0 – 234 |
| near-black pixels | 0 | 51 – 252 (pure black outlines) |
| max saturation | 0.65 | 1.00 |
| hue | one warm band (sandstone) | grey-blue (stairs), black + orange (chests) |

Everything below fixes those five axes.

## 1. Projection, lighting, scale of the world

- **Strict flat 2D orthographic**, like the rooms: an object is seen straight from above /
  as a flat map symbol. No perspective, no isometric angle, no receding sides, no horizon.
  A chest is a lid seen from above with a thin front edge, not a 3/4 RPG chest; an entrance
  is a doorway or stair mouth in the floor plane, not a portal drawn in elevation.
- **Lighting is even and from straight above** (matches the wall strips: block tops one step
  lighter, undersides one step darker). No side bias, no specular dots, no rim light, no glow,
  no cast shadow on the floor. A sprite may carry at most a **1 authored px contact row** in
  `#48351e` under its base; drop shadows are decided in ticket 4 (default: none).
- **Characters (enemies, tokens) are drawn front-facing, standing on their contact point** — the
  top-down-game convention the team tokens already use; a skeleton seen from straight above would be
  a blob. Objects (chest, entrance, urn, key) stay seen from above. Decided on the skeleton prototype.
- **Apparent world scale:** the room floor is 64 × 60 authored px (128 × 120 screen). A
  standing human-sized enemy is ~16–20 authored px tall (¼–⅓ of the floor height); a chest is
  ~16 wide; a key ~10–12; giants ~24. Nothing wider or taller than **24 authored px (48 screen,
  37 % of the floor width, 40 % of its height)**. Ticket 4 fixes the per-category numbers.

## 2. Pixel density

- Author every sprite at **half size** and register it with `scale: 2` in `art/manifest.json`,
  exactly like the kit. The atlas build upscales nearest-neighbour; on screen one art pixel is a
  2 × 2 block, the same as the floor and walls.
- Never ship a 1× sprite (32 × 32 authored = 32 × 32 screen) — that is the density mismatch of
  the old stand-ins. `scripts/build-atlas.mjs` refuses non-uniform 2 × 2 blocks, so an
  upscaled export is caught; a genuinely fine sprite is not, so the manifest entry is the check.
- Minimum feature size 2 authored px (a 1 px line is only allowed for the outline and joints);
  no single-pixel noise, no dithering, no anti-aliased edges. The kit has none.

## 3. Palette

The content palette is the **kit palette plus a short list of material tones**. Retro Diffusion
gets it as `input_palette`; authored pixels use it literally.

| role | hex | lum | use |
|---|---|---|---|
| outline / deepest crevice | `#2c1f10` | 33 | the wall-joint colour; the darkest tone in the kit |
| darkest permitted | `#1e150a` | 22 | only inside openings (a dark stair mouth, chest interior); ≤ 10 % of pixels |
| floor shadows | `#48351e` `#523c20` | 50, 56 | contact row, underside of forms |
| sandstone (floor set) | `#5c4527` `#634b2b` `#6a512f` `#715836` | 64–80 | stone objects, stair treads, urns, plinths |
| sandstone (wall set) | `#352615` `#443118` `#543e23` `#5f4828` `#745c3a` `#896a3e` | 40–110 | carved stone, block edges, the lightest stone tone is `#896a3e` |
| aged wood | `#4a3220` `#5e4128` `#7a5a38` | 50–90 | chest bodies, handles |
| dark bronze / worn metal | `#4f4326` `#6b5a30` `#8a7a44` | 62–115 | bands, locks, keys — muted, never gold-yellow |
| bone / dusty beige | `#8c7a5c` `#a08c68` | 124–142 | skeletons, bone rewards, highlights on pale stone |
| worn gold (details only) | `#7a5c28` `#8e6e2c` `#9a7830` `#b8923c` | 95–147 | lock plates, band caps, studs, a key's bow — never a whole object, and the two light tones count toward the 10 % light-pixel cap |
| faded accent (tiny amounts) | `#5b7d8a` teal, `#a53f2a` red, `#5c6b3a` moss/slime green | ≤ 25 % of the sprite's pixels, saturation ≤ 0.45 after mixing | carvings, slime, zombie/ghoul skin, glowing-eye pixels (max 2 px) |

Prohibited:

- **pure black or anything with luminance < 20** (`#000000`, `#010103`, `#100502` …) — the old
  chests' outlines. Outline is `#2c1f10`, full stop, unless the owner approves darker for one asset.
- **luminance > 150** anywhere, and > 120 on more than 10 % of the pixels (no white, no bright
  highlights, no gold glints). Bone beige is the ceiling. Exception: a subject *made of* bone
  (skeleton, bones reward) is beige all over; for those the highlight cap counts pixels above 145
  (`content-check --bone`, bone beige itself is 124–142) — the 150 ceiling and the mean-luminance range still hold.
- **saturation > 0.70** in any pixel (kit maximum 0.65); hue outside the warm band (roughly
  20°–50°) except the accent row.
- more than **12 colours** in a small/medium sprite, **16** in a large enemy (kit pieces use 5–12).
- pure grey / blue-grey (the old stairs): every neutral tone must be warm (R > G > B).

## 4. Outline and shading

- One authored pixel of `#2c1f10`, **selective**: outline where the sprite meets the floor and
  where a form needs separating; no outline where the sprite is already darker than the floor.
  Never a closed black ring around the whole sprite.
- Interior shading = at most **three steps** of one material (dark / mid / light from the table),
  flat fills, no gradients, no dithering. Highlights are the material's light step, never a
  lighter colour from another row.
- Contrast: a sprite's mean luminance should sit **between the floor (≈ 84) and the wall
  highlights (110)**, its darkest pixel ≥ 22, its lightest ≤ 150. If it needs to read stronger,
  use silhouette and a contact row, not brighter colours.
- Detail level = the wall strip: a few clear blocks, one carved line, one joint. If the wall
  strip would look plain next to the sprite, the sprite has too much detail.

## 5. Transparency, anchor, export

- RGBA PNG, alpha **0 or 255 only**, no semi-transparent fringe (generate on a plain white
  background with `remove_bg`, then check the edge; a white halo means re-cut).
- The PNG is the **authored size** (e.g. 16 × 16, not 32 × 32); the canvas is trimmed to the
  sprite plus at most 1 px margin, an even width and height.
- **Anchor / origin = bottom centre of the footprint** (the point where the object touches the
  floor). The renderer positions a sprite by that point on a slot's contact point (ticket 4/10);
  a sprite never has built-in empty rows under its base. Until ticket 10 lands the renderer
  still uses the 32 × 32 `CONTENT_SLOT` rect at (64, 52); new sprites are centred in it.
- One file per state (`content_chest_01` closed, `content_chest_open_01`), no sheets.

## 5b. Placement and scale (ticket 4)

Encoded in `client/src/game/roomKit.ts` (`CONTENT_AREA`, `CONTENT_SLOTS`, `slotRect`) and held by tests; the
renderer only reads them. Screen px on the 160 × 160 cell; the floor is 128 × 120 at (16, 24).

| | rule | value |
|---|---|---|
| content area | floor inset 18 px from the side walls, 8 px from the top wall, ending 20 px above the label band (owner, 2026-10-01: content 16 px up so the heroes below stay clear of it) | x 34–126, y 32–80 |
| label band | two 16-px lines above the label baseline (floor bottom − 8) — UI, never content | y 100–144 |
| primary object (entrance, chest, urn) | ≤ 3/8 floor width × 1/3 floor height; centre lane | ≤ 48 × 40, contact point (80, 72) |
| enemy | ≤ 5/16 floor width × 2/5 floor height; centre lane, shares it with the primary object (a room shows ONE subject) | ≤ 40 × 48, contact point (80, 80) |
| reward / key / loot | ≤ 5/32 floor width, square; right lane | ≤ 20 × 20, contact point (116, 72) |
| interaction marker (lock, ?, arrow) | 1/8 floor width, square; left lane, top | 16 × 16, contact point (44, 50) |

- **Anchor = bottom centre of the footprint** on the slot's contact point; sprites have no empty rows under
  the base, so the contact row sits on the floor plane. No vertical offset per sprite — if a sprite needs
  to "float", it is the wrong sprite.
- **Collision footprint** = the sprite's rect from `slotRect()`; tokens (layer 9) may walk over it, wear
  overlays (layer 2 / 6) never enter the content area's centre lane (`CLEAR_RECT` guards the middle 60 %).
- **Prohibited zones:** wall bands, corners, door pieces and the 8 px of floor next to a door mouth, the label
  band, the corridor. `roomKit.test.ts` proves every slot's maximum box is inside the content area, off the
  doors and the label band, and that the lanes are pairwise disjoint.
- **Distance from walls ≥ 18 px** (side) / **20 px** (top); **from doorways ≥ 18 px** (a door mouth is in the
  wall band, the content area never reaches it).
- **Scale between categories is intentional:** rat < key < chest < skeleton < entrance < giants, all inside
  the caps above; ticket 7 writes the per-enemy heights.
- **Shadows: none.** Even top light, a 1-px contact row inside the sprite at most. Decided here, not revisited
  per sprite.
- A sprite larger than its slot is a bug, not a scaling job: the registry test fails and the sprite is re-authored.

## 6. Naming

`<category>_<what>_<NN>.png`, lower-case, underscores, two-digit index; state or variant as an
extra word before the index. Files in `art/gen/`, manifest entry `{ name, file, w, h, scale: 2,
optional: true, $comment: "Content kit ticket N: …" }`, atlas frame = the name.

| category | examples |
|---|---|
| `content_` — architecture and containers | `content_entrance_01`, `content_chest_01`, `content_chest_open_01`, `content_chest_damaged_01`, `content_urn_01` |
| `enemy_` — encounter sprites | `enemy_skeleton_01`, `enemy_rat_01`, `enemy_zombie_01`, `enemy_ghoul_01`, `enemy_slime_01`, `enemy_hill_giant_01`, `enemy_moss_giant_01` |
| `reward_` — dropped/loot objects | `reward_bones_01`, `reward_bait_01`, `reward_big_bones_01` |
| `ui_marker_` — gameplay markers drawn in the world | `ui_marker_oneway_01` (done, marker-kit-01: an east-pointing arrow the renderer rotates), `ui_marker_boss_01`, `ui_marker_locked_01` (the key sprite + gate cover locked doors today) |

Rejected takes → `art/gen/candidates/<name>-takeN.png`; every generation logged in
`art/PROMPTS.md` (batch 8) with style, size, palette, references, prompt, cost, verdict.

Atlas state (ticket 12, 2026-09-29): the manifest is ordered by category (floors, walls, corners, doors,
corridors, wear, content, enemies, plate chrome) and holds only frames that code draws; the pre-kit
stand-ins (`stairs`, `chest_*`, `key_*`, decor, old overlays) are gone, so every content role resolves
purely from `content_*` / `enemy_*` names and a role without art draws nothing. Full table:
`art/ROOM-KIT.md` "Asset usage".

## 7. Generation recipe (Retro Diffusion)

- Style `rd_pro__topdown` (structured sprites need RD Pro; `rd_tile__tile_object` turns forms
  into blobs), width/height = authored size (min 12), `input_palette` = the table above as a
  swatch PNG, `reference_images` = a kit room render (`client/public/art/kit-room-combos-x3.png`
  crop) plus every already-approved content sprite, `bypass_prompt_expansion: true`, prompt
  states "flat top-down map symbol, plain white background, muted sandstone tomb, no black
  outline, no highlights" — never the words "pixel art", never "fantasy RPG icon".
- Estimate first (`estimate_inference_cost`); one RD Pro sprite ≈ $0.18 goes ahead, a batch
  needs the owner's OK in chat.
- Post-process: `remove_bg`, trim, run `scripts/content-check.mjs`, remap stray colours to the
  nearest palette entry (the checker lists them), then place it in a room.
- **Authoring is the fallback (and often the answer) for architectural pieces.** If a take fails the
  checker or does not read as its subject, do not keep rolling: build the piece from the kit's own
  colours in a small deterministic script (`scripts/content-<what>.mjs`, like the doors, corners and
  wear lines), log both in `art/PROMPTS.md`, and let the owner judge the result in the room.
  Generation earns its cost on organic subjects (enemies, rubble), not on rectangles of stone.

## 8. Comparison rules against the room (the acceptance test)

A sprite passes only if **all** hold, checked in this order:

1. **Density:** shown ×2 via `scale: 2`; its pixels are the same size as the floor's.
2. **Darkest:** no pixel below luminance 20; outline colour is `#2c1f10` (or `#1e150a` inside
   openings, ≤ 10 % of pixels).
3. **Lightest:** no pixel above luminance 150; ≤ 10 % of pixels above 120.
4. **Colours:** ≤ 12 (≤ 16 for large enemies); ≥ 80 % of pixels within RGB distance 28 of a
   palette entry; every pixel warm (R ≥ G ≥ B) except accent pixels; saturation ≤ 0.70.
5. **Contrast:** mean luminance 60–110.
6. **In situ (ticket 2 onwards):** rendered on `/preview` at 1× and 2× inside its room next to
   empty rooms and a weathered room; the sprite must not be the sharpest, brightest or busiest
   thing in the frame; silhouette readable at 1× from arm's length; it must not read as an icon
   floating over the floor (contact row / anchor on the floor plane).
7. **Owner approval** of the in-situ screenshot before any variant or sibling is made.

Rules 2–5 are what `scripts/content-check.mjs` prints; rule 6 is the screenshot; rule 7 is chat.

## 3c. UI neutral rows (item-use modal, agreed 2026-10-01)

UI chrome only (the item-use modal and later panels), never board sprites. Full table, roles and the rule exceptions
(no luminance cap, reds up to saturation 0.80): `art/ITEM-MODAL.md` §3b.

| row | tones |
|---|---|
| parchment | `#a8875a` `#b8955f` `#c29d68` `#d6b882` `#e3c590` `#e8d9b0` `#ecd3a2` |
| stone frame | `#6f5a40` `#977c5a` `#b89b75` `#cdb48c` |
| iron | `#3a3430` `#4b4642` `#6a625a` `#8a8178` |
| brass | `#6b5a30` `#7a5c28` `#9a7830` `#b8923c` `#d0a048` |
| gem red | `#5a1a16` `#a02622` `#c8402e` `#e88a6a` |
| button red / brown | `#5c1a18` `#7e2120` `#a2392e` / `#3f2c20` `#604330` `#7d5a40` |

## 3d. Item palette (inventory icons, owner 2026-10-03)

Inventory icons (`ui_item_*`) are global collectibles, not props of the first board — the owner's verdict on the first
twelve: "they all look too brown / alike due to being tied to the first board's design; each item needs its own
identity but still follow the 2D style". So an icon's colours come from what the object is MADE of, drawn from the kit
browns **plus** these material rows (`ITEM_ROWS` in `scripts/kit-palette.mjs`; letter map in `scripts/icon-kit.mjs`):

| row | tones (dark → light) | for |
|---|---|---|
| steel | `#3b3f46` `#5a6069` `#7f8791` `#a6adb5` `#cfd4d8` | polished steel / silver: padlocks, anchors, blades, rims, white speculars |
| iron | `#3a3430` `#4b4642` `#6a625a` `#8a8178` | dark worn iron, warm grey: bomb shells, rivets, rough grey stone |
| parchment | `#a8875a` `#c29d68` `#d6b882` `#e3c590` | paper, scrolls, maps (the modal's own parchment row) |
| brass | `#d0a048` | one light brass tone above the kit's worn gold |
| ivory | `#c4b48e` `#ddd0ad` | bone that reads as bone, above the kit's dusty beige |
| ink | `#1c2230` | ink, deep glass shadow |
| red | `#5a1a16` `#a02622` `#c8402e` `#e88a6a` | wax, liquids, ribbons, embers |
| green | `#2f5a2e` `#4e8a3a` `#7fb24f` | cloth, cords, liquids, return / nature magic |
| blue | `#24405e` `#3a6a95` `#5b9ac8` `#9ccfe8` | gems, glass, water, cold magic |
| purple | `#4a2d6a` `#7a4fa8` `#b08ad8` | teleport / arcane magic |
| portal | `#652c8c` `#8c3fa3` `#b862b8` `#e7b3e2` | the portal's own magenta (PORTAL.md spiral) — anything tied to the portal, e.g. the Portal Anchor's ring |
| glow | `#a9dde3` | pale magic core, glass glint |

What stays the same as board content: the outline `#2c1f10`, alpha 0/255, ≤ 12 colours per icon, no pixel below
luminance 20, one top-left light. What `content-check --icon` relaxes: palette = kit + item rows, cool hues allowed,
luminance ceiling 215 (pale parchment / steel), up to 60 % highlight pixels, saturation ≤ 0.80 (liquids, wax), mean
luminance 60–140. Wood, leather, rope and sandstone still use the kit browns — a shield face IS wood. Board-specific
theming on an item needs a lore or gameplay reason (former sprites skill §4 "When board theming is allowed").

## 9. Labels are UI, not art (ticket 9)

Room names ("Entrance", "Chest", "Skeletons: 5 Bones"), door-key labels and reward names are Pixi
bitmap text in the label layer (8 in the room z-order), never drawn into a sprite. Defined in
`client/src/game/art.ts` (`LABEL_STYLES`, `FONT.label`) and placed by `PixiBoard.tsx`.

| | rule |
|---|---|
| font | Tiny5 (OFL, `client/public/fonts/`), installed as a Pixi bitmap font, nearest scaling |
| size | 16 px = exact 2× pixels (8 font units per pixel), line height 18 |
| fill | **parchment beige `#e8d9b0`** — warm, in the sandstone family, clearly not floor or wall |
| outline | 2 px, joint brown `#2c1f10` (the kit's darkest tone, never black) |
| shadow | none |
| alignment | centred on the room's x centre |
| placement | baseline 8 px above the floor's bottom edge (y 136); the label band is y 100–144 |
| max line length | wrap width = cell − 40 = 120 px ≈ 15 characters; at most 2 lines; longer names are shortened in the data, never a third line |
| spacing from content | ≥ 4 px: the enemy contact point is y 80, the primary object's y 72 |
| corridor key label | same style, on the corridor's centre, above the one-way arrow when both exist |

Candidates compared on the real board (`/art/labels-compare.png`, rows: parchment, muted gold
`#c9a24a`, warm off-white `#f3ebdc`, previous OSRS yellow on black):

![label candidates on the board](/art/labels-compare.png)

Muted gold sinks into the floor (too close to the wall highlight), off-white is stark against the
sandstone, OSRS yellow reads as a HUD from another game. Parchment keeps contrast over every floor
variant and wear level without competing with the sprites. The alternatives stay installable for
review: `/preview?label=gold|white|osrs` (dev only). Plate chrome (titles, START HERE, team tags)
keeps its own orange / white on black — it is outside the rooms and not part of this rule.

## 9b. Content renderer (ticket 10)

A room's content is data before it is pixels: `resolveContent(kind, state, available)` in
`client/src/game/roomKit.ts` yields `{ type, sprite, enemy, reward, label, marker }` (e.g.
`{ type: 'chest', sprite: 'content_chest_01', label: 'Chest' }`); `configParts()` turns it into sprite
parts on the lane contact points; `mazeLayout()` stores both on the cell; `roomContent()` in
`PixiBoard.tsx` draws that container (sprites → label) separately from the room shell; the config's `marker: 'unknown'` is data only — since the fog-of-war veil marks unvisited rooms, no '?' is drawn (owner, 2026-09-29).
Per role the first available atlas name wins (`content_entrance_01` before `stairs`, …), so a sprite is
swapped by adding it to the manifest, never by touching the renderer. Task rooms get their enemy from the
task title (`enemies.ts`); kinds without art show only the label. A locked corridor shows the key sprite
above its "… key" label. Team inventory (React panel) is outside this layer.

## 11. Integration scene (ticket 11)

`/preview?scene=content` (dev) renders six rooms side by side at gameplay scale — empty (a task room
without enemy art), entrance, chest, enemy, reward/key (an opened chest with its key), more weathered —
joined by corridors, one of them locked. Room ids are picked so the wear hash gives clean / clean / worn /
clean / worn / weathered. Captured 2026-09-29:

![six rooms at 1×](/art/content-scene-x1.png)

![the middle rooms at 2×](/art/content-scene-x2.png)

Checklist against §8 (all content sprites present at that date):

| check | result |
|---|---|
| nothing looks imported from another game | pass — entrance, both chests, key and skeleton sit in the floor plane at the room's pixel size |
| pixel density consistent across environment and content | pass — every sprite is authored ½ and shown ×2 like the kit |
| contrast differences intentional | pass — the skeleton (bone) is the lightest thing by design; chests and entrance sit between floor and wall highlight |
| palette coherent | pass — all sprites pass `content-check` on the shared palette; gold only as fittings |
| no harsh outlines | pass — every outline is `#2c1f10`; the old black-outlined stand-ins no longer appear in rooms |
| labels readable, not dominating | pass — parchment on joint brown; a two-line label stays above the bottom wall and below the contact points |
| content distinct enough for gameplay | pass at 1×; the key is the smallest readable element (20 × 14) |
| known overlap | wear pieces in the bottom corners can sit under the ends of a long two-line label; the label is drawn above and outlined, so it stays legible — accepted |

Outside this epic and unchanged here: the boss alcove chrome ("! BOSS !" over the task text) and the win
chest are plate chrome (`board-plates-and-bosses`).

## 10. Process rule (owner)

For each category: one prototype → into an approved room → compare with the environment
(rules above) → revise → owner approves → only then variants or siblings. Never a library in one
pass. **The room environment is never changed to accommodate a content sprite.**
