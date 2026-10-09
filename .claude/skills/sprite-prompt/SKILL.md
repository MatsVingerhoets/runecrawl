---
name: retro-diffusion-item-prompts
description: Write production-ready Retro Diffusion prompts for RuneCrawl inventory item sprites. Use whenever an item needs a new visual concept, an existing sprite lacks identity, or Retro Diffusion should be used instead of hand-authoring the sprite concept. This skill writes prompts for Retro Diffusion; it does not draw the sprite itself unless explicitly asked to run generation afterward.
---

# Retro Diffusion Item Prompts

This skill creates high-quality Retro Diffusion prompts for RuneCrawl inventory item sprites.

Its job is **prompt writing, not sprite creation**.

The workflow is:

1. understand the item and its gameplay identity
2. decide what physical object or visual metaphor best represents it
3. define silhouette, material, focal feature, colour identity, and depth
4. write the Retro Diffusion prompt
5. optionally write one alternate prompt if the concept is abstract or easy to misread
6. stop and present the prompt(s) for generation

Do not replace Retro Diffusion with a hand-authored sprite concept.

The generated image is a concept source that can later be cleaned, redrawn, snapped to palette, or finalized by the sprite pipeline.

## 0. Core rule

When this skill is invoked:

> You are not creating the sprite. You are writing the exact subject prompt that Retro Diffusion should receive.

Do not:

- draw the sprite yourself
- produce a pixel grid
- simplify the object into a glyph
- skip Retro Diffusion because the object seems simple
- make a final production sprite unless explicitly asked after the prompt stage

The output should be immediately usable as a Retro Diffusion prompt.

## 1. Visual benchmark

All item prompts should aim for the same visual cadence as the approved Cloak of Invisibility reference:

- compact physical object
- full object visible
- strong readable silhouette
- layered construction
- visible material
- interior depth
- deliberate highlights and shadows
- one dominant identifying feature
- clear colour identity
- enough detail to feel like a miniature illustrated object
- still readable when reduced to a small game icon

The target is not minimalist iconography.

The target is:

> a small illustrated object that still reads cleanly as a game item.

Even simple items should feel like real objects rather than symbols.

## 2. Item-first design

Inventory items belong to the global RuneCrawl item system.

They are not automatically themed after the current board.

Do not default item prompts toward:

- Egyptian styling
- desert styling
- sand
- ochre
- brown
- muted gold
- dusty relic treatment
- local architecture
- board-specific motifs

unless the item is explicitly board-specific.

Design priorities:

1. item archetype readability
2. physical object identity
3. material readability
4. gameplay or fantasy identity
5. focal feature
6. colour identity
7. optional regional flavour

The item must read as itself before it reads as part of a biome.

## 3. Physical object, not symbol

Every prompt must describe the item as a small physical object.

Do not reduce items to:

- flat symbols
- logos
- abstract emblems
- circles with runes
- rectangles with marks
- generic UI glyphs
- featureless blobs

Even simple objects need structure.

Examples:

- key → bow, shaft, teeth, metal thickness, bevel, highlight and shadow
- coin → minted rim, face detail, edge thickness, metal reflection
- bomb → rounded body, cap or fuse mount, fuse, curved shading
- map → parchment sheet, folds, torn or curled corners, ink markings
- cloak → hood opening, shoulders, folds, split hem or drape, inner shadow, trim
- mirror → reflective face, frame, handle or charm loop, bright glint, thickness

## 4. Prompt construction order

For every item, decide the following before writing the final prompt.

### 4A. Object concept

Ask:

> What physical object best represents this item?

If the gameplay concept is abstract, choose a concrete visual metaphor.

Examples:

- recall → return stone, inward spiral relic, home-marked talisman
- tracking → rune with directional mark, locator shard, marked compass fragment
- teleport → portal token, warped medallion, displacement rune object
- boss locator → locator device with boss emblem and pointer
- greed → hands clutching treasure
- curse → burdened object marked by a dark curse

Do not rely on abstract magic alone when a concrete object metaphor can communicate more.

### 4B. Silhouette

Define a silhouette that is recognizable from the outside shape.

Prefer:

- hooks
- handles
- split cloth
- protruding quills
- asymmetrical folds
- framed circles
- dangling elements
- pointed forms
- openings
- visible negative space

Avoid generic:

- oval
- square
- circle
- blob

unless the object genuinely requires it.

### 4C. Large forms

Describe 2–4 major structural parts.

Examples:

- cloak → hood + shoulders + body + lower tails
- compass → case + rim + needle + center hub
- ink set → bottle + neck + quill
- mirror → frame + reflective face + loop/handle
- pouch → tied neck + sagging body + closure

The object should feel constructed.

### 4D. Material

State the dominant material explicitly.

Examples:

- polished steel
- aged iron
- purple cloth
- pale parchment
- dark leather
- clear glass
- carved stone
- ivory bone
- brass
- silver
- crystal
- painted enamel

Material cues:

- metal → crisp highlight, hard contrast, reflective planes
- cloth → folds, softer transitions, layered drape, deep interior shadow
- leather → soft creases, matte finish, edge wear
- parchment → pale body, curled edges, ink markings, subtle texture
- stone → matte planes, chipped or carved edges, weight and thickness
- glass/gem → sharp highlights, internal contrast, translucent or crystalline depth
- magic → internal light, unusual colour contrast, luminous center or magical accent

### 4E. Focal feature

Every item needs one dominant identifying feature.

Examples:

- key → bow or teeth
- compass → needle
- eye → iris
- potion → liquid
- contract → blood seal
- mirror → reflection
- rune → central marking
- portal item → warped core
- thief item → hand grasping loot
- mimic item → bait or chest-like cue

This feature should be easy to notice at small size.

### 4F. Colour identity

Choose colours from the item itself.

Do not default to brown because the first dungeon board is brown.

Use appropriate object colours such as:

- purple cloak
- blue-grey steel
- pale parchment
- red wax
- cyan rune
- green gem
- violet magic
- ivory bone
- silver metal
- blue glass
- red potion

Brown is appropriate when the material is actually brown:

- wood
- leather
- rope
- dirt
- some parchment
- some bronze

Do not force unrelated objects into the same warm palette.

### 4G. Depth and contrast

Every prompt should imply:

- deep shadow anchor
- midtone body
- bright highlight or focal contrast
- overlap or layering where relevant

The object should not look like outline + flat fill.

## 5. Retro Diffusion prompt style

Write the prompt as a concise visual description of the subject.

Describe:

- what the object physically is
- its silhouette
- materials
- dominant colours
- major structural parts
- focal feature
- visible depth
- magical or thematic cue if needed
- full object visible
- centered
- small margin around it
- plain white background

Do not use vague style filler such as:

- "pixel art"
- "fantasy RPG icon"
- "retro game item"
- "game asset"
- "cool fantasy object"

Do not describe:

- UI frames
- hotbar slots
- modal windows
- labels
- item names as text
- decorative backgrounds
- dungeon rooms
- scenery

The generated image should contain only the object.

## 6. Required prompt ending

Unless a specific Retro Diffusion route requires different wording, end prompts with framing equivalent to:

> full object visible, centered, small margin around the object, plain white background

## 7. Abstract item handling

Some RuneCrawl items represent gameplay mechanics rather than literal objects.

For these, do not use generic magic symbols by default.

Instead, choose a physical metaphor that communicates the mechanic.

Examples:

- **Boss Locator** — use an ornate target ring, pointer or needle, and a boss emblem such as a skull or crown.
- **Random Teleport** — use a warped medallion, portal token, cracked dimensional disk, or spiral core with displaced outer ring.
- **Recall Stone** — use a carved stone with an inward spiral, return arrow, or home/base mark.
- **Tracking Rune** — use a carved shard with a directional rune, pointer mark, trail, or path engraving.
- **Curse of Burden** — use a heavy chained weight, cursed sack, dark burden stone, or oppressive hanging charm.

## 8. Complexity rule

All item types should follow the same quality cadence.

Do not simplify an item merely because the concept is simple.

A basic key and a legendary magical artifact should both feel deliberately constructed.

The difference should come from:

- ornament
- magical effects
- material richness
- focal complexity

not from one being a real object and the other being a flat symbol.

Simple items can have fewer parts, but still need:

- thickness
- material
- light
- shadow
- form

## 9. Detail target

The goal is not maximum detail.

The goal is meaningful detail.

Add detail only when it improves:

- recognition
- material
- depth
- character
- gameplay identity

Avoid:

- random texture
- decorative noise
- unnecessary micro-detail
- excessive ornament
- cluttered silhouettes

The object should still reduce cleanly into a small sprite.

## 10. Failure modes

Reject and rewrite the prompt if it is likely to produce any of these.

- **Flat glyph** — the prompt describes only a symbol rather than a physical object.
- **Brown default** — the prompt pushes unrelated items toward brown, tan, ochre, gold, or desert styling without a material reason.
- **Board bleed** — the item looks like a prop from a specific dungeon board rather than a global inventory item.
- **Generic magic** — the prompt uses "glowing rune" or "magic symbol" instead of defining a concrete object.
- **Weak silhouette** — the object is likely to become a generic circle, rectangle, or blob.
- **No material** — the prompt never states what the object is made of.
- **No focal feature** — the object lacks one dominant identifying feature.
- **Scene generation** — the prompt describes scenery, rooms, characters, or background elements.
- **Over-decoration** — the prompt adds so much ornament that the item loses readability.

## 11. Output format

For each item, output exactly this structure:

```
<Item Name>

Visual intent:
<one concise sentence describing what the item should visually communicate>

Retro Diffusion prompt:
"<production-ready prompt>"

Alternate prompt:
"<optional alternate concept prompt, or 'Not needed'>"

Materials / colours:
- <dominant material / colour>
- <secondary material / colour>
- <accent if applicable>

Must-read feature:
<the one feature that must survive reduction to sprite size>

Avoid:
<the most likely failure mode for this specific item>
```

Do not add extra commentary unless asked.

## 12. Alternate prompt rule

Provide an alternate prompt when:

- the concept is abstract
- the item has multiple plausible visual metaphors
- the first concept may read ambiguously
- the owner is actively exploring designs

Do not provide an alternate prompt merely to create more output.

For simple concrete objects such as a key or coin, one strong prompt is usually enough.

## 13. Batch workflow

When asked to write prompts for multiple items:

- process every requested item
- keep the same output structure
- vary the actual object design
- do not reuse the same palette across unrelated objects
- do not repeat the same silhouette pattern
- keep each prompt independent
- make sure each item has its own material and focal identity

Before returning the batch, review it as a set:

- too many brown items?
- too many circles?
- too many medallions?
- too many generic runes?
- too many centered symmetrical objects?
- too many gold trims?
- too many similar magical glows?

If yes, revise the prompts before presenting them.

## 14. Existing reference rule

If the owner provides or names an approved visual reference, use it for:

- detail cadence
- material richness
- silhouette clarity
- contrast
- object construction

Do not copy its:

- colour palette
- subject
- ornament
- regional theme

unless explicitly requested.

For the approved Cloak of Invisibility reference, use it as the benchmark for:

- object depth
- material readability
- layered construction
- authored richness

not as a template that makes every item purple, gold-trimmed, or cloak-like.

## 15. Generation handoff

After writing prompts, stop.

Do not automatically:

- generate all items
- author final sprites
- snap palettes
- edit manifests
- rebuild atlases

unless the owner explicitly asks to continue.

The next stage belongs to Retro Diffusion generation and then the RuneCrawl sprite-finalization workflow.

## 16. Checklist

Before returning a prompt, verify:

- [ ] prompt describes a physical object
- [ ] silhouette is defined
- [ ] major forms are defined
- [ ] material is explicit
- [ ] colour identity comes from the item
- [ ] focal feature is explicit
- [ ] depth / shadow / highlight are implied
- [ ] no automatic board theming
- [ ] no generic brown default
- [ ] no flat symbol treatment
- [ ] no unnecessary scenery
- [ ] full object visible
- [ ] centered
- [ ] small margin
- [ ] plain white background
- [ ] prompt is concise enough for Retro Diffusion
- [ ] item should remain readable after reduction
- [ ] batch does not collapse into repeated palettes or silhouettes

## 17. Generation settings (only when the owner says to generate)

Prompt writing stops at §15. When the owner asks to send a prompt to Retro Diffusion, send it the same way every time, so the detail level lands between "blocky / simple" and "noisy" (owner, 2026-10-04: an RD Pro prompt-helper take was too detailed, a bypassed 64-px take too simple):

- **Cost first:** `estimate_inference_cost`, state it; one take < $0.25 may go ahead, more needs the owner's OK.
- **Style:** `rd_pro__default`.
- **Size:** 48 × 48 — owner's pick over 64 × 64 (2026-10-04, `/art/icon-cloak-rd-48-vs-64.png`). The icon IS the 48-px take: hotbar 72 px (1.5×, since 2026-10-09), modal 3× (144 px).
- **Prompt expansion: ON** (do not set `bypass_prompt_expansion`). Expansion is what gives the object depth and a lively pose; the detail cap below keeps it from going noisy.
- **Detail cap:** add before the framing ending: `clean readable shapes, 3-4 tones per material, bold dark outline, no fine stripes or dithering`.
- **Pose:** three-quarter view or an asymmetric pose; never a flat straight-on symmetric object.
- **No reference image.** Tested 2026-10-04: the owner's cloak as `reference_images` did not carry its pose or flare and made the take stiffer (front-on); the same settings without it gave the owner's pick.
- **Background:** keep "plain white background" in the prompt but do NOT use `remove_bg` (it left a white block); remove the white locally by flood fill from the corners.
- **After:** download to `art/gen/candidates/<sprite>-take<N>.png`, log the row in `art/PROMPTS.md` (settings, prompt, cost, verdict), show a capture, then stop for the owner. When the owner picks a take, add it to `PICKED` in `scripts/rd-icons.mjs` and run it (background → transparent, nothing else) and add the id to `client/src/game/itemIcon.ts` if new.

**Settled 2026-10-04 (owner: "take 3 looks the best"):** the settings above, exactly as used for cloak take 3 (`art/PROMPTS.md` batch 14 row 3, `art/gen/candidates/ui_item_cloak_rd-take3.png`) — 48 × 48, `rd_pro__default`, expansion on, detail cap, three-quarter pose, no reference, white flood-filled locally. Take 3 is the detail benchmark for the next items. Fade / transparency effects (e.g. the cloak's vanishing hem) never rendered at 48 px.

**Family variants (owner 2026-10-09: "those keys look fabulous"):** for the same object in another material (iron / steel keys from the bronze), send the PICKED take as `reference_images` plus its seed, and change only the material words. That kept the silhouette exactly. Encode the reference with `node scripts/png-indexed.mjs <take> <out>` (short base64), then decode your pasted copy and `cmp` it before sending. The "no reference" rule above is for NEW objects only.

**Lessons 2026-10-09 (batch 16):** pale grey smoke on a white background is dropped or overflows the frame. What worked was a compact device with a small wisp ("a few gentle wisps … small and close to the object"). A black or magenta background left fringes or a non-flat backdrop. "Bone" needs construction words (segments, joints, knobbed ends, a leather wrap), or RD paints a white metal key. The hotbar shows icons at 72 px (`HOTBAR_ICON`), the modal at 144 px. Candidate sheet: `node scripts/rd-sheet.mjs <out> <takes…>`. RD sometimes draws the object on a card / panel (ink take 1, greedy hands take 1: two flat colours, the card is part of the image) — retake with "the <object> alone with nothing behind it" added; that fixed both. Background removal (`scripts/rd-icons.mjs`): flood fill from every edge pixel (item icons); enclosed white is cleared ONLY for icons in `HOLES` (the keys), because RD often draws pure-white highlights (the shield's rim, the mirror's glass) that look exactly like an enclosed hole.

## 18. Never edit a Retro Diffusion sprite (owner, 2026-10-04)

The generated image IS the sprite. Do not downscale it, redraw it, recolour or palette-snap it, add effects to it, or
"clean it up" by hand — that is why RuneCrawl uses Retro Diffusion in the first place. (2026-10-04: cloak take 3 was
squeezed 48 → 24 px, recoloured and given a hand-drawn hem; the owner: "the icon looks way worse now".)

- If a take is wrong, change the prompt or settings and generate a new take (cost first) — never fix it by hand.
- The only allowed step is making the white background transparent, untouched otherwise.
- If the game needs a different size or look, ask the owner how; do not resample.
