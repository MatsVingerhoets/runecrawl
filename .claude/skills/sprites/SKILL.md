---
name: sprites
description: Make one game sprite the RuneCrawl way — item icons (hotbar + modal), enemies and bosses, kit pieces, idle / death animation frames — from spec through visual design, palette check, review captures and the owner's one-at-a-time approval. Use whenever a ticket needs a new sprite or icon, when a boss or monster needs a reference-based look from the OSRS Wiki, or when a generated take must be made kit-legal and visually readable.
---

# Sprites — one repeatable loop per sprite

Every sprite in this project follows the same loop:

1. write a one-line spec
2. choose the correct route
3. establish the visual design
4. check readability and form
5. make it kit-legal
6. inspect it in the real UI
7. log it
8. get the owner's approval on ONE sprite before expanding the family

The strict visual reference for everything is:

- `art/CONTENT-KIT.md` — palette, density, outline, naming
- `art/ROOM-KIT.md` — board pieces
- `art/BOSS-ROOM.md` — bosses

Memory rules that bind here:

- `board-visuals-agree-before-building`
- `verify-visually-before-done`
- `osrs-wiki-source`

A sprite is not finished because it passes a palette or script check.

It must also **read correctly as its subject**.

---

# 0. Before anything: the spec line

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

A family gets **ONE prototype approved first**.

Examples:

- all keys
- all compasses
- all potion variants
- animation families
- related monster variants

Do not build the family before the prototype is approved.

---

# 1. Pick the route

| Subject | Route | Why |
|---|---|---|
| Geometric things: keys, slots, frames, shields, bombs, compasses, doors, pillars | **Authored** — pixel grid in `scripts/<kit>-kit.mjs` using `write(name, rows)` and a letter → kit-colour map | exact palette, deterministic geometry, deliberate pixels |
| Organic things: creatures, bosses, bags, rubble | **Generated** — Retro Diffusion through MCP (`rd_pro__default` for figures, `rd_pro__topdown` for board props) | useful for organic silhouettes and shapes |
| **Item icons — any subject** | **Generated concept → authored final** — one RD take for visual direction, then redraw deliberately in `scripts/icon-kit.mjs` | the modal displays icons at 5×; generated wobble, vague form and accidental pixels become obvious |
| Frames of an approved sprite | **Derived** — transform the approved PNG using a script such as `scripts/warden-kit.mjs` | animation frames must remain visually consistent |

## Important rule for item icons

Retro Diffusion is **concept art only**.

Do not trace the generated take blindly.

The authored final must deliberately improve:

- silhouette
- proportion
- shape hierarchy
- lighting
- material cues
- focal detail
- outline quality

If the generated design contains accidental asymmetry, vague side shapes, noisy pixels or weak shading, fix them.

Generation suggests the design.

The authored grid decides the final sprite.

---

# 2. Generation cost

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

---

# 3. References — bosses and monsters

Bosses and monsters are based on their OSRS look.

The **OSRS Wiki is the only source** for both the name and visual reference.

```bash
node scripts/sprite-ref.mjs "Tumeken's Warden"
node scripts/sprite-ref.mjs Zulrah --file "Zulrah (serpentine).png"
```

Each writes `art/ref/wiki/<slug>.png`.

That folder is **git-ignored on purpose**: the renders are Jagex's copyright and are a design reference only.

- never committed
- never shipped
- never pasted into the atlas

In the generation call:

- pass the reference as `reference_images` (RD Pro styles take up to 9)
- add the approved kit sprites the new one must sit beside, e.g. `art/gen/boss_warden_01.png` for a second boss
- downscale the wiki render to ≤ 256 px on the long side first (no ImageMagick here — use `pngjs` as in `scripts/sprite-snap.mjs`)
- describe the SUBJECT: shape, pose, colours, "whole body visible", "a small margin around the figure", "on a plain white background"
- never write "pixel art", never "fantasy RPG icon"
- `bypass_prompt_expansion: true`, `remove_bg: true`, `input_palette` = the kit swatch when the style accepts one
- note the seed for the log

---

# 4. Check readability and form

Before any palette work, look at the take or the grid at 8× (a quick `pngjs` nearest-neighbour upscale) and at its real screen size, and answer honestly:

- does it read as its subject at a glance, without the name next to it?
- is the silhouette clean and the main shape symmetric where the subject is symmetric?
- is there one focal detail (the pupil, the key's bow, the boss's eye) and does it stand out?
- is the outline closed and even, with no accidental notches or stray pixels?
- do the materials read (stone vs gold vs cloth) with the kit's one highlight + one shadow step?

A take that fails here is **not** fixed by snapping colours. Author it (§1), or redraw the authored grid. Do not keep rolling takes.

---

# 5. Make it kit-legal

```bash
node scripts/kit-swatch.mjs [--extra "#8e6e2c"]                     # the palette PNG for `input_palette` (art/gen/kit_swatch.png)
node scripts/sprite-snap.mjs art/gen/<take>.png art/gen/<name>.png --canvas 24 --max-colours 12   # icons: fixed canvas
node scripts/sprite-snap.mjs art/gen/<take>.png art/gen/<name>.png --extra "#8e6e2c,#a53f2a" --pad 1  # figures: trim + margin
node scripts/sprite-scale.mjs art/gen/<name>.png art/gen/<name>_m.png 20   # and 16 for `_s` — local, keeps transparency
node scripts/content-check.mjs art/gen/<name>.png [--icon] [--large] [--bone]
```

- `sprite-snap` hardens alpha to 0/255, snaps every colour to the nearest kit colour (plus the material tones allowed with `--extra`), merges the rarest colours until `--max-colours` remain, and either centres the sprite on a fixed `--canvas` (icons) or trims and pads a transparent margin so nothing touches the edge (figures).
- `sprite-scale` derives the smaller hotbar sizes by majority colour. Never use Retro Diffusion's `k_centroid_downscale` for that — it flattens transparency to black.
- `content-check` is the acceptance test from `art/CONTENT-KIT.md` §8. `--icon` lets a UI icon carry up to 60 % highlight pixels (it sits in the dark slot and must read at 48 px), `--large` allows 16 colours for bosses, `--bone` relaxes the highlight rule for bone-coloured subjects.
- Authored grids (`scripts/<kit>-kit.mjs`, `scripts/icon-kit.mjs`) write both `art/gen/` and `client/public/art/ui/` themselves; they still run through `content-check`.

---

# 6. Inspect it in the real UI

Icons: copy to `client/public/art/ui/<name>.png`, add the item id to `ICONS` in `client/src/game/itemIcon.ts`, write `_m` and `_s` too. Board / boss pieces: the `art/manifest.json` row + `npm run art:build`.

Then capture with the browser skill, at both widths, in the real UI — never a preview strip alone:

- icon → the hotbar slot (`/preview?scene=hotbar` and the live hotbar) **and** the item modal (5×), desktop + `--width 390`
- enemy / boss → inside its room on the live board, hero beside it for scale
- animation → two or three frames apart, plus the console check

Look at every capture yourself before showing it. Save the ones the owner will judge under `client/public/art/<ticket>-*.png` and link them as full `https://runecrawl-dev.matsv.me/art/...` URLs.

---

# 7. Log it

Add a row to `art/PROMPTS.md` (the batch table of that track): sprite, recipe (style, size, palette, references, seed), prompt, cost, result / lesson.

- for authored sprites the recipe is the script name and the cost is 0 USD
- a rejected take or sprite stays in the log with the reason
- a lesson that changes the loop also goes into this skill

---

# 8. Get the owner's approval

Stop and show the owner the ONE sprite: "here is the prototype in a slot and in the modal, OK to do the family?"

- no family work before that answer
- record the verdict in the ticket and `.daedalus/PROGRESS.md`
- if the owner names a problem (shape, brightness, material), fix that sprite and show it again — do not move on

---

# Checklist (copy into the ticket)

- [ ] spec line in the ticket; cost estimated and stated
- [ ] reference fetched with `sprite-ref` (bosses / monsters) — in `art/ref/wiki/`, not committed
- [ ] readability and form checked at 8× and at screen size (§4)
- [ ] take snapped (+ `sprite-scale` for `_m` / `_s`) + `content-check` PASS, or authored in a kit script
- [ ] all sizes written, icon map / manifest updated, atlas rebuilt
- [ ] captures: real UI, desktop + 390 px, looked at, linked as full URLs
- [ ] `art/PROMPTS.md` row; owner's verdict recorded before the family
