---
name: sprites
description: Make one game sprite the RuneCrawl way — item icons (hotbar + modal), enemies and bosses, kit pieces, idle / death animation frames — from spec through visual design, differentiation, palette check, review captures and the owner's one-at-a-time approval. Use whenever a ticket needs a new sprite or icon, when a boss or monster needs a reference-based look from the OSRS Wiki, or when a generated take must be made kit-legal, visually readable, and distinct from neighbouring sprites.
---

# Sprites — one repeatable loop per sprite

Every sprite in this project follows the same loop:

1. write a one-line spec
2. choose the correct route
3. establish the visual design
4. check readability, form, material and contrast
5. check set differentiation
6. make it kit-legal
7. inspect it in the real UI
8. log it
9. get the owner's approval on ONE sprite before expanding the family

The strict visual reference for everything is:

- `art/CONTENT-KIT.md` — palette, density, outline, naming
- `art/ROOM-KIT.md` — board pieces
- `art/BOSS-ROOM.md` — bosses

Memory rules that bind here:

- `board-visuals-agree-before-building`
- `verify-visually-before-done`
- `osrs-wiki-source`

A sprite is not finished because it passes a palette or script check.

It must also:

- read correctly as its subject
- have a clear focal point
- feel visually alive
- remain distinct beside neighbouring sprites

A good sprite row should feel cohesive without becoming repetitive.

For inventory items, cohesion means belonging to RuneCrawl's global item language — not inheriting the palette or visual mood of whichever board happens to exist first.

## 0. Before anything: the spec line

Write one line into the ticket and say it in chat before generating or drawing:

> `<name_01>` — <subject>, <authored W×H> (→ <screen size>), route <authored | generated | generated-concept→authored>, reference <none | OSRS Wiki "<page>">, judged in <hotbar slot + modal | room | boss room>.

Names follow `art/CONTENT-KIT.md` §6:

- `ui_item_<id>_01`
- plus `_m` and `_s`
- `boss_<name>_01`
- `enemy_<name>_01`
- `_idle_fNN`
- `_dead`

Current authored sizes:

- icons: 24×24 → 48 px on screen
- `_m`: 20×20 → 40 px below 560 px wide
- `_s`: 16×16 → 32 px on phones
- bosses: ≈ 40×48 authored → ×2 on screen
- enemies: ≤ 32×32

A family gets ONE prototype approved first.

Examples:

- all keys
- all compasses
- all potion variants
- animation families
- related monster variants

Do not build the family before the prototype is approved.

## 1. Pick the route

| Subject | Route | Why |
|---|---|---|
| Geometric things: keys, slots, frames, shields, bombs, compasses, doors, pillars | **Authored** — pixel grid in `scripts/<kit>-kit.mjs` using `write(name, rows)` and a letter → kit-colour map | exact palette, deterministic geometry, deliberate pixels |
| Organic things: creatures, bosses, bags, rubble | **Generated** — Retro Diffusion through MCP (`rd_pro__default` for figures, `rd_pro__topdown` for board props) | useful for organic silhouettes and shapes |
| **Item icons — any subject** | **Generated concept → authored final** — one RD take for visual direction, then redraw deliberately in `scripts/icon-kit.mjs` | the modal displays icons at 5×; generated wobble, vague form and accidental pixels become obvious |
| Frames of an approved sprite | **Derived** — transform the approved PNG using a script such as `scripts/warden-kit.mjs` | animation frames must remain visually consistent |

### Important rule for item icons

Retro Diffusion is concept art only.

Do not trace the generated take blindly.

The authored final must deliberately improve:

- silhouette
- proportion
- shape hierarchy
- lighting
- material cues
- focal detail
- outline quality
- row-level distinction from nearby icons

If the generated design contains accidental asymmetry, vague side shapes, noisy pixels or weak shading, fix them.

Generation suggests the design.

The authored grid decides the final sprite.

## 2. Generation cost

Generation costs real money.

Always call `estimate_inference_cost` first and state the price in chat.

Current guideline:

- one RD Pro still ≈ USD 0.18 → may proceed
- batch generation → wait for owner approval
- animation generation → wait for owner approval
- anything over USD 0.25 → wait for owner approval

These are free:

- `fix_pixel_art`
- cost estimates
- `get_balance`

Do not generate repeated takes trying to brute-force a weak design.

If a take contains a useful concept but weak execution, author it.

## 3. References — bosses and monsters

Bosses and monsters are based on their OSRS look.

The OSRS Wiki is the only source for both the name and visual reference.

```bash
node scripts/sprite-ref.mjs "Tumeken's Warden"
node scripts/sprite-ref.mjs Zulrah --file "Zulrah (serpentine).png"
```

This writes:

`art/ref/wiki/<slug>.png`

That folder is git-ignored intentionally.

The reference is:

- not committed
- not shipped
- not pasted into the atlas
- used only as design reference

For generation, pass the source as `reference_images`.

RD Pro supports up to 9 references.

Also include approved RuneCrawl sprites when visual matching matters, for example:

`art/gen/boss_warden_01.png`

Downscale wiki renders to ≤ 256 px on the long side before sending.

ImageMagick is not installed.

Use the `pngjs` nearest-neighbour approach from:

`scripts/sprite-snap.mjs`

The MCP tools take base64 image data, not file paths: encode the downscaled PNG (`base64 -w0 <file>`) and pass that.

### Prompt style

Describe the actual subject:

- body shape
- silhouette
- pose
- colours
- major distinguishing features
- whole body visible
- small margin around subject
- plain white background

Do not use vague prompt language such as:

- "pixel art"
- "fantasy RPG icon"
- "retro game item"

Use:

`bypass_prompt_expansion: true`

`remove_bg: true`

Use `input_palette` when supported.

Record the seed.

## 4. Visual design rules

Before worrying about palette legality, judge whether the sprite is actually good.

### Inventory-item priority

Inventory items are global collectible objects, not environment props.

Design item icons in this order:

1. item archetype readability
2. material readability
3. focal feature / gameplay identity
4. kit cohesion
5. optional regional or board flavour

Do not allow board flavour to overpower the first three.

An inventory item should read first as itself, not as a miniature prop from the current room.

### Global item palette rule

The item UI uses a global visual language.

Item icons may use a broader range of controlled material tones and accent colours than any single board.

Do not automatically tint inventory items toward:

- the first board's dominant hue
- the current room's palette
- sand / ochre / tan / muted gold
- local architecture
- dust or ageing effects
- Egyptian motifs

unless the item is explicitly board-specific.

Use board palettes only as a soft compatibility check.

The item's own material and gameplay identity come first.

### When board theming is allowed

Board- or biome-specific theming is appropriate only when one of these is true:

- the item is explicitly local loot from that biome
- the item is a room prop rather than an inventory item
- the item's lore or function depends on that region
- the owner explicitly requested environmental theming

Otherwise, keep the item globally readable and visually independent.

For item icons especially, use this construction order:

1. silhouette
2. large forms
3. key identifying feature
4. shading / material
5. small accents

Do not start with tiny details.

At 24×24, every pixel cluster must earn its place.

## 4A. One-second readability test

Before snapping or polishing an item icon, inspect it at:

- authored 24×24
- hotbar scale: 48 px
- modal scale: 120 px

Ask:

> If someone saw this for one second without the item name, would they understand what kind of object it is?

If no:

- change the silhouette
- exaggerate the identifying feature
- simplify internal shapes
- improve lighting
- redraw

Do not rely on the item name to explain the sprite.

## 4B. Silhouette rule

The outer silhouette should contribute to recognition.

Bad:

- generic oval
- generic square
- generic blob
- meaning exists only as an internal symbol

Good:

- distinctive projection
- recognizable handle
- uneven mass where appropriate
- clear opening / blade / gem / hook / pouch / buckle / spike / lens
- intentional negative space

The silhouette does not have to identify the exact item alone, but it should narrow the object category.

## 4C. Shape hierarchy

Every icon should have visual hierarchy.

Use:

- 1 primary shape
- 1–2 secondary forms
- 0–2 tiny accents

The eye should know where to look first.

Do not give every edge, panel and detail equal contrast.

Avoid icons where:

- every region is equally important
- both halves mirror each other with no focal point
- internal detail competes with the silhouette

## 4D. Focal feature

Every item icon must have one dominant identifying feature.

Examples:

- key → teeth / bow
- compass → needle
- potion → liquid + stopper
- eye → iris
- bomb → fuse
- shield → shield face / emblem
- scroll → rolled ends
- pouch → opening / drawstring

If the icon has no obvious focal feature, redesign it before polishing.

The focal feature may be slightly exaggerated for readability.

Readability is more important than realistic proportions.

## 4E. Value groups and lighting

Use 2–3 clear value groups where possible:

- shadow
- midtone
- highlight

Do not fill the icon with several near-identical midtones.

Default RuneCrawl icon light direction:

> top-left

Unless an existing family has a different established convention.

This is the rule for UI icons (hotbar, modal). Board content — enemies, bosses, kit pieces — keeps the kit's own rule from `art/CONTENT-KIT.md` §1: even light from straight above, block tops one step lighter, undersides one step darker, no specular dots, no rim light, no glow.

Lighting must describe the form.

Highlights should not simply trace every edge.

Avoid:

- full outline highlights
- random bright pixels
- equal brightness on opposing surfaces
- central highlights unrelated to shape

## 4F. Material readability

The icon should communicate its dominant material.

Possible material reads include:

- metal
- wood
- stone
- bone
- cloth
- leather
- glass
- gem
- magical energy

Use material-specific cues.

### Metal

- harder highlight
- stronger value contrast
- small bright specular regions
- crisp planes

### Wood

- softer value transitions
- limited directional grain
- less specular contrast

### Stone

- chunkier shapes
- dull highlights
- irregular edges sparingly

### Bone

- warmer highlight
- softer material contrast
- uneven organic shape

### Cloth / leather

- softer folds
- fewer sharp highlights
- curved value transitions

### Glass / gem

- stronger internal contrast
- deliberate specular highlights
- clear light-facing and dark-facing planes

### Magic / energy

- internal brightness
- controlled glow-like contrast
- still retain a readable core shape

Texture should support the material.

Do not use texture as filler.

## 4G. Detail budget

At 24×24:

- 1 primary feature
- 1–2 secondary forms
- 0–2 tiny accents

Remove any pixel cluster that does not improve:

- recognition
- material
- depth
- focal hierarchy

Tiny decorative noise is not detail.

Detail should survive both 48 px and 120 px display.

## 4H. Perspective and pose

Do not default every icon to a perfectly centered front view.

Prefer a slight angle or tilt when it improves:

- silhouette
- depth
- readability
- material

Use strict symmetry only when the item's identity benefits from it.

A small controlled asymmetry often reads better than perfect bilateral symmetry.

Do not introduce asymmetry merely for decoration.

## 4I. Common icon failure modes

Reject or redraw if any of these apply.

### Pancake form

The icon has an outline but little believable volume.

Fix with:

- stronger planes
- clearer lighting
- better overlap
- stronger value separation

### Center-stripe syndrome

A single vertical line, stripe or symbol carries most of the visual identity.

The object should read from shape and structure too.

### Muddy middle

Too many similar midtones collect in the center.

Reduce colours or strengthen separation.

### Ambiguous appendages

Side bulges or protrusions do not clearly represent anything.

Either define them or remove them.

### Symmetry without hierarchy

Both sides mirror each other but nothing attracts the eye.

Create a focal feature.

### Over-beveling

Every edge receives a highlight.

This flattens the object instead of giving it depth.

### Outline dependence

Removing the dark outline would destroy the perceived form.

Interior shading should also describe the object.

### Generated wobble

The contour drifts by single pixels without structural reason.

Correct the outline manually.

### Decorative noise

Tiny colour clusters exist solely because the generated take contained them.

Remove them.

### Modal collapse

The sprite looks acceptable at hotbar scale but looks:

- empty
- crude
- muddy
- accidental
- badly proportioned

when shown at 120 px.

Author it more deliberately.

### Palette-legal but dead

The icon passes `content-check` but lacks:

- focal point
- volume
- character
- subject clarity

Passing the script is not visual approval.

## 4J. Set differentiation check

Item icons are judged individually and as a row.

Before approval, place the candidate beside existing hotbar icons and check:

- does it remain identifiable at a glance?
- does it avoid collapsing into the same hue/value range as neighbours?
- does it have a distinct focal feature?
- does it contribute a different silhouette class, angle, or material read where helpful?
- does it visually belong to the kit without disappearing into it?

If the icon matches the row too closely in colour, value, silhouette, or structure, revise it.

A good icon row should feel cohesive but not repetitive.

## 4K. Category accents

Where the subject benefits from emphasis, permit one controlled accent colour or accent value zone.

Use accents to strengthen identity, such as:

- liquid colour in potions
- iris colour in eyes
- wax seals on parchment
- rune glow on magic items
- gem or inlay on metal items
- danger accents on bombs or cursed objects

Guideline:

- accent occupies roughly 3–10% of the icon
- accent supports the subject
- accent should not become noise

Do not flatten every icon into the same brown/gold mood if the subject would read better with a controlled accent.

## 4L. Material lane separation

Different item families should not all shade the same way.

Check that:

- metal reads metallic
- parchment reads fibrous / flat
- glass reads translucent / reflective
- wood reads softer
- bone reads warmer and organic
- magic reads energized or unusual

If multiple icons from different families share near-identical surface treatment, revise them for stronger material separation.

## 4M. Specialness test

Before approval, answer:

> What makes this icon visually special relative to the current icon row?

Acceptable answers include:

- unique silhouette
- stronger accent
- unique focal symbol
- different material read
- stronger contrast hierarchy
- clearer angle or pose

If the answer is weak, the icon likely needs revision.

## 4N. Contrast hierarchy

Each icon should contain:

- at least one deep shadow anchor
- a readable midtone body
- one clear highlight or focal contrast zone

Avoid icons that live entirely in the midrange.

A sprite can be muted in palette and still be vivid in contrast.

## 4O. Silhouette-class variation

When reviewing icons as a row, note their broad silhouette class, for example:

- circular / oval
- vertical
- horizontal
- hooked
- pointed
- framed / rectangular
- dangling / narrow

Avoid approving adjacent or closely related item icons that share the same silhouette class, angle, and value structure unless sameness is intentional.

This is a soft review rule, not a hard blocker.

## 4P. Anti-board-bleed rule

Reject or revise an inventory icon if it shows board bleed.

Board bleed means the icon looks visually trapped inside one board's biome instead of reading as an independent item.

Typical symptoms:

- unrelated items all becoming brown / tan / ochre
- everything looking dusty, ancient, sun-faded, or Egyptian by default
- different materials receiving nearly identical warm shading
- every object looking like a relic even when it should look polished, magical, fresh, metallic, glassy, or utilitarian
- local room motifs appearing without a gameplay or lore reason
- the whole hotbar reading like fragments of one room instead of a collection of loot and tools

If board bleed is present:

- restore the item's natural material
- restore its own focal colour or value contrast
- remove unnecessary environmental ageing
- remove irrelevant regional ornament
- compare again against the full hotbar, not the board alone

The first board must never become the default palette for the global item system.

## 4Q. Material freedom for inventory items

Inventory items may use controlled material palettes appropriate to the actual object.

Examples include:

- steel / silver / iron
- brass or gold where justified
- pale parchment
- dark ink
- red / blue / green liquids
- coloured glass
- ivory bone
- brown rope or wood
- coloured gems
- cool magical highlights
- warm magical highlights
- enamel or painted surfaces

The goal is not maximum saturation.

The goal is for different object families to look like different things.

A steel anchor should not be forced into the same brown treatment as parchment.

A potion should not inherit a desert palette when its liquid identity would benefit from another colour.

A magical item should be allowed a stronger accent when that improves recognition.

The tooling follows this rule: `content-check --icon` validates against the ITEM palette (`ITEM_PALETTE` in `scripts/kit-palette.mjs` — the kit browns plus steel, ivory, parchment, ink, red / blue / green liquids and glass, gem blue, magic purple), not against the board kit's warm-only envelope. The kit outline colour stays the shared outline so icons still belong to the same 2D style.

## 4R. Row colour-distribution check

Before approving an item icon, inspect the current hotbar row as a whole.

Ask:

- are too many icons sitting in the same brown / tan / ochre family?
- are unrelated materials receiving the same warm treatment?
- does the row contain enough cool, pale, dark, metallic, glassy, or coloured accents where subjects justify them?
- are all icons being artificially aged?
- does the row look like a collection of distinct items, or like debris from one room?

If the row is dominated by one board's palette without intentional reason, revise the affected icons.

Do not solve this by randomly making everything colourful.

Solve it by restoring each item's own material logic and identity.

## 4S. Collectible presence test

Inventory icons should feel like things worth noticing and picking up.

Before approval, ask:

> Does this look like a distinct collectible/tool, or merely like another muted prop?

An item may create presence through any of these:

- strong silhouette
- crisp metal highlight
- vivid but controlled liquid
- pale parchment against a dark UI
- coloured gem
- unusual iris
- magical glow
- striking symbol
- high-value contrast
- distinctive orientation

Not every item must be bright.

Every item should have a reason to exist visually.

## 4T. Cadence benchmark — the Cloak of Invisibility (owner brief, 2026-10-03)

Every item follows the visual cadence of the approved Cloak of Invisibility: a compact pixel-art OBJECT that reads at once at small size yet feels like a miniature illustrated object, not a flat UI symbol. The target is NOT minimalist iconography. The cloak is the benchmark for cadence and finish — not for palette or subject.

The target, per sprite:

- clear silhouette
- strong object identity
- visible material
- layered construction
- interior depth
- deliberate highlights and shadows
- one strong focal feature
- enough detail to feel authored and collectible
- still readable at 24×24 authored size

This applies to ALL items, even simple ones — keys, coins, bombs, maps, tools. Do not simplify a basic item into a generic glyph because its concept is simple: a key still has thickness, metal planes, bow structure, teeth, shadow and highlight; a coin is minted and dimensional; a bomb is an object with a fuse, body curvature and material separation.

What the cloak does that every item must do:

- strong recognisable silhouette
- multiple structural parts
- interior shadow
- material-specific folds / surfaces
- controlled asymmetry
- strong darks and bright highlights
- clear separation between major forms
- one dominant identity colour
- secondary accents used intentionally
- no flat brown wash
- no generic "ancient relic" treatment unless the item calls for it

Design order for every sprite:

1. **Silhouette** — identifiable from the outer shape. No generic circles, rectangles, blobs or over-symmetrical forms unless the object genuinely is one.
2. **Large forms** — clear structural masses: overlaps, protrusions, insets, handles, folds, rims, caps, openings, frames, blades, straps.
3. **Depth** — interior shadow, overlap and plane changes so it feels three-dimensional. Never outline + flat fill only.
4. **Material** — metal: crisp highlights, harder contrast · cloth: folds, softer transitions · leather: soft folds, edge wear · parchment: pale, flat, fibrous · stone: chunky, matte · glass / gems: sharp internal contrast, specular · magic: internal luminosity or unusual contrast.
5. **Focal feature** — one visually dominant identifier (teeth or bow, needle, reflection, iris, liquid, blood seal, rune mark, gem, portal core, grasped loot …).
6. **Colour identity** — from the item itself, never the current board. Inventory items belong to a global item system. Do not default to brown, tan, ochre or muted gold; brown only dominates where the material is brown. Strong identity colours may fill most of the sprite (purple cloak, blue steel, cyan rune, green gem, red potion, ivory bone, pale parchment, silver metal, violet magic …).
7. **Contrast** — every sprite has a deep anchor shadow, a clear midtone body and a bright highlight / focal zone. Nothing lives entirely in the midrange.
8. **Detail** — enough to feel illustrated, not symbolic; every detail serves recognition, material or depth. No random noise.
9. **Pixel quality** — deliberate clusters; no generated wobble, no single-pixel noise, no accidental tangents, no outline inconsistencies.
10. **Consistency** — all items share outline discipline, pixel density, lighting direction, contrast strength and authored quality — but NOT the same brown palette, silhouette, material treatment or focal structure. A collection of distinct loot objects from one game, not recoloured symbols or fragments of one board.

Before accepting each sprite, ask — and revise if any answer is no:

- Does this look like a physical object rather than a UI symbol?
- Can I tell what it is without reading the label?
- Does the material read clearly?
- Does it have enough interior depth?
- Does it have one strong focal feature?
- Does it have its own colour identity?
- Does it match the Cloak of Invisibility in authored detail and visual richness?
- Would it still look interesting enlarged in the item modal?

Practical: author these as literal 24-row grids (like `cloak` in `scripts/icon-kit.mjs`), not helper-call sketches — layered construction needs every pixel placed. Budget per icon: 8–12 colours, 2–3 structural parts minimum, one `z`/`k` anchor shadow, one `W`/`A`/`g` class highlight.

## 5. Generated concept → authored final

For item icons:

1. generate one concept take
2. inspect the concept
3. identify what is worth keeping
4. discard accidental details
5. author the final pixel grid manually

Before redrawing, explicitly identify:

- intended silhouette
- primary form
- secondary forms
- focal feature
- light direction
- dominant material
- likely accent zone
- how it will differ from neighbouring icons
- whether it is global or intentionally board-specific
- which colours come from the item itself rather than the environment

The authored version should normally be cleaner and more readable than the generated take.

Do not preserve generated mistakes because they happened to exist in the concept.

If the generated concept does not read as the subject, do not keep rerolling indefinitely.

Either:

- modify the prompt once if the concept is fundamentally wrong
- or switch to authored design

## 6. Make it kit-legal

```bash
node scripts/kit-swatch.mjs [--extra "#8e6e2c"]

node scripts/sprite-snap.mjs \
  art/gen/<take>.png \
  art/gen/<name>.png \
  --canvas 24 \
  --max-colours 12

node scripts/sprite-snap.mjs \
  art/gen/<take>.png \
  art/gen/<name>.png \
  --extra "#8e6e2c,#a53f2a" \
  --pad 1

node scripts/sprite-scale.mjs \
  art/gen/<name>.png \
  art/gen/<name>_m.png \
  20

node scripts/sprite-scale.mjs \
  art/gen/<name>.png \
  art/gen/<name>_s.png \
  16

node scripts/content-check.mjs \
  art/gen/<name>.png \
  [--icon] \
  [--large] \
  [--bone]
```

`sprite-snap`:

- hardens alpha to 0/255
- snaps colours to nearest kit colour
- allows approved material tones through `--extra`
- merges rare colours until `--max-colours`
- centres icons on fixed canvas
- trims figures
- adds transparent margin

`sprite-scale` derives smaller hotbar sizes using majority colour.

Never use Retro Diffusion `k_centroid_downscale` for `_m` or `_s`.

It flattens transparency to black.

`content-check` is the acceptance test from `art/CONTENT-KIT.md` §8.

Options:

- `--icon` → item palette (`ITEM_PALETTE`), cool colours allowed, up to 60% highlight pixels
- `--large` → up to 16 colours for bosses
- `--bone` → relaxed highlight rules for bone subjects

Important:

> `content-check` validates technical kit compliance. It does not validate visual quality.

A sprite that fails to read as its subject must be redesigned, not merely palette-snapped.

## 7. Self-critique before placement

Before placing the sprite into the game, write a short internal critique.

Exactly four points:

- **reads well:** what works visually
- **weakest area:** what is least convincing
- **stands out because:** what makes it distinct from nearby icons
- **show-worthy because:** why this version is good enough for owner review

Example:

> reads well: clear compass silhouette and strong needle focal point  
> weakest area: outer brass rim still slightly heavy  
> stands out because: the blue needle accent and diagonal tilt separate it from the neighbouring key and eye  
> show-worthy because: immediately reads at 48 px and retains structure at modal scale

If you cannot explain why it stands out and why it is show-worthy, revise it before continuing.

## 8. Place it and inspect it

### Icons

Copy to:

`client/public/art/ui/<name>.png`

The kit scripts write both locations.

Add the item id to:

`client/src/game/itemIcon.ts`

Write:

- base
- `_m`
- `_s`

Capture the sprite in:

- `/preview?scene=hotbar` (`&items=a,b,c` fills the slots with any registry items)
- live hotbar
- item modal
- desktop (1280 px — the target; owner 2026-10-03: no extra work for phones, tablets barely)

Judge both contexts (slot and modal).

A sprite may read differently in a slot than in the modal.

Also inspect it beside neighbouring icons in the actual hotbar.

The icon is not approved until it works both alone and in the row.

### Board / boss pieces

Update:

`art/manifest.json`

Then:

```bash
npm run art:build
```

Capture it:

- in its actual room
- beside the hero for scale
- against the real room palette

Do not judge it only against transparency or a preview strip.

### Animation

Capture:

- two or three frames apart
- actual game placement
- console check

## 9. Review criteria

Before owner review, verify:

### Subject

- immediately recognizable
- focal feature obvious
- silhouette supports identity

### Form

- believable volume
- consistent perspective
- clean overlaps
- no ambiguous protrusions

### Lighting

- consistent direction
- values separate forms
- no random highlights

### Material

- dominant material reads correctly
- texture is intentional
- surface treatment fits the item family

### Pixel quality

- clean clusters
- no generated wobble
- no useless isolated pixels
- no accidental tangents

### Contrast

- contains a deep anchor shadow
- contains a readable body tone
- contains a clear highlight or focal contrast zone
- does not live only in the midrange

### Differentiation

- does not collapse into the same colour mood as neighbours
- does not duplicate a nearby icon's silhouette too closely
- has a distinct focal feature
- contributes variety to the row while still fitting the kit
- does not inherit the current board palette without a reason
- retains item-specific material identity

### Board independence — inventory icons

- reads as a global item rather than a room prop
- regional theming is intentional, not automatic
- no unnecessary sand / ochre / tan bias
- no artificial ageing unless the item calls for it
- the item's own material palette remains dominant

### UI

- readable at 48 px
- deliberate at 120 px
- readable in the 56-px desktop slot
- visually belongs beside existing sprites
- stands out enough in the real hotbar

If any category fails badly, revise before showing it.

## 10. Save review captures

Save captures under:

`client/public/art/<ticket>-*.png`

Link them using full URLs:

`https://runecrawl-dev.matsv.me/art/...`

Show the sprite in context.

Do not present only:

- raw PNG
- enlarged nearest-neighbour preview
- palette strip

The owner judges the in-game result.

For item icons, include:

- the icon alone
- the icon in the hotbar row beside neighbouring items
- the icon in the modal
- desktop width (no phone captures — owner 2026-10-03)

## 11. Log and ask

Add a row to:

`art/PROMPTS.md`

Record:

- sprite
- route
- style
- size
- palette
- references
- seed
- prompt
- cost
- result
- lesson

For authored sprites:

`cost = 0 USD`

Rejected sprites remain in the log with the rejection reason.

Then stop and show ONE prototype.

Ask:

> Here is the prototype in the slot and modal, plus beside the neighbouring icons in the row. OK to do the family?

Do not proceed with the family before approval.

Record the verdict in:

- ticket
- `.daedalus/PROGRESS.md`

## Checklist

Copy into the ticket:

- [ ] spec line written and stated in chat
- [ ] correct route chosen
- [ ] cost estimated and stated
- [ ] OSRS Wiki reference fetched if boss / monster
- [ ] reference stored only under `art/ref/wiki/`
- [ ] generated concept visually reviewed before redraw
- [ ] silhouette passes one-second read
- [ ] focal feature is clear
- [ ] shape hierarchy is deliberate
- [ ] lighting direction is consistent
- [ ] dominant material reads correctly
- [ ] detail budget respected
- [ ] no common icon failure modes
- [ ] category accent considered where helpful
- [ ] contrast hierarchy is present
- [ ] row-level differentiation checked
- [ ] material lane separation checked
- [ ] specialness test answered
- [ ] inventory item checked for board bleed
- [ ] global-vs-board-specific decision recorded
- [ ] row colour distribution checked
- [ ] material palette comes from the item, not the current board
- [ ] collectible presence test passed
- [ ] final authored version improves on generated take
- [ ] sprite snapped / authored
- [ ] `content-check` PASS
- [ ] `_m` and `_s` generated where required
- [ ] icon map / manifest updated
- [ ] atlas rebuilt
- [ ] self-critique written
- [ ] real UI capture made
- [ ] desktop capture made
- [ ] hotbar + modal checked for icons
- [ ] hotbar row comparison checked for icons
- [ ] room placement checked for enemies / bosses
- [ ] `art/PROMPTS.md` updated
- [ ] owner's verdict recorded
- [ ] family work blocked until prototype approval
