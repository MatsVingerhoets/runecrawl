---
name: sprites
description: Make one game sprite the RuneCrawl way — item icons (hotbar + modal), enemies and bosses, kit pieces, idle / death animation frames — from spec through palette check, review captures and the owner's one-at-a-time approval. Use whenever a ticket needs a new sprite or icon, when a boss or monster needs a reference-based look from the OSRS Wiki, or when a generated take must be made kit-legal.
---

# Sprites — one repeatable loop per sprite

Every sprite in this project was made the same way: a one-line spec, a route (hand-authored grid or
Retro Diffusion), the content-kit palette check, review captures in the real UI, and the owner's OK
on ONE sprite before its family follows. This skill is that loop written down. The strict visual
reference for everything is `art/CONTENT-KIT.md` (palette, density, outline, naming) and, for the
board, `art/ROOM-KIT.md`; bosses add `art/BOSS-ROOM.md`. Memory rules that bind here:
`board-visuals-agree-before-building`, `verify-visually-before-done`, `osrs-wiki-source`.

## 0. Before anything: the spec line

Write one line into the ticket and say it in chat before generating or drawing:

> `<name_01>` — <subject>, <authored W×H> (→ <screen size>), route <authored | generated>,
> reference <none | OSRS Wiki "<page>">, judged in <hotbar slot + modal | room | boss room>.

Names follow `art/CONTENT-KIT.md` §6: `ui_item_<id>_01` for icons (plus `_m` and `_s`),
`boss_<name>_01` for bosses, `enemy_<name>_01` for monsters, `_idle_fNN` / `_dead` for frames.
Sizes that exist today: icons 24×24 authored → 48 px on screen, `_m` 20×20 → 40 px (below 560 px
wide), `_s` 16×16 → 32 px (phones); bosses ≈ 40×48 authored → ×2 on screen; enemies ≤ 32×32.
A family (all keys, all compasses) gets ONE prototype approved first, then the rest.

## 1. Pick the route

| Subject | Route | Why |
|---|---|---|
| Geometric things: keys, slots, frames, shields, bombs, compasses, doors, pillars | **Authored** — a pixel grid in `scripts/<kit>-kit.mjs` (`write(name, rows)` with a letter → kit-colour map; see `hotbar-kit.mjs`, `modal-kit.mjs`) | free, exact palette, deterministic, three sizes from one function |
| Organic things: creatures, bosses, bags, rubble | **Generated** — Retro Diffusion through the MCP (`rd_pro__default` for figures, `rd_pro__topdown` for board props) | reads as its subject; hand pixels fight on organics |
| **Item icons** (any subject) | **Generated sketch → authored grid**: one RD take for the design, then redraw it in `scripts/icon-kit.mjs` in the take's colours | the modal shows icons at 5× (120 px); a raw take's uneven outline and lopsided shapes show there (Oracle Eye, 2026-10-03) — every pixel must be deliberate |
| Frames of an approved sprite (idle breath, pulse, death, crumble) | **Derived** — a script that transforms the approved PNG (`scripts/warden-kit.mjs` pattern), never a re-generation | frames always match the base sprite |

Generation costs real money. **Always** `estimate_inference_cost` first and state the price in chat:
one RD Pro still ≈ USD 0.18 goes ahead on its own; a batch, an animation, or anything over USD 0.25 waits
for the owner's OK. `fix_pixel_art`, cost estimates and `get_balance` are free.

## 2. References (bosses and monsters)

Bosses and monsters are based on their OSRS look. The OSRS Wiki is the only source for the name
AND the image:

```bash
node scripts/sprite-ref.mjs "Tumeken's Warden"                      # the page's lead render
node scripts/sprite-ref.mjs Zulrah --file "Zulrah (serpentine).png"  # a specific file on the page
```

Each writes `art/ref/wiki/<slug>.png`. That folder is **git-ignored on purpose**: the renders are
Jagex's copyright, used as a design reference only — never committed, never shipped, never pasted
into the atlas. In the generation call pass the reference as `reference_images` (RD Pro styles
take up to 9; also add the approved kit sprites it must sit beside, e.g. `art/gen/boss_warden_01.png`
for a second boss). Downscale the wiki render to ≤ 256 px on the long side before sending (ImageMagick
is not installed — use the `pngjs` nearest-neighbour approach in `scripts/sprite-snap.mjs` or let the
MCP tool read the file path). Describe the SUBJECT in the prompt (shape, pose, colours, "whole body
visible", "a small margin around the figure", "on a plain white background"); never write "pixel art",
never "fantasy RPG icon". `bypass_prompt_expansion: true`, `remove_bg: true`, `input_palette` = the
kit swatch when the style accepts one, seed noted for the log.

## 3. Make it kit-legal

```bash
node scripts/kit-swatch.mjs [--extra "#8e6e2c"]                     # the palette PNG for `input_palette` (art/gen/kit_swatch.png)
node scripts/sprite-snap.mjs art/gen/<take>.png art/gen/<name>.png --canvas 24 --max-colours 12   # icons: fixed canvas
node scripts/sprite-snap.mjs art/gen/<take>.png art/gen/<name>.png --extra "#8e6e2c,#a53f2a" --pad 1  # figures: trim + margin
node scripts/sprite-scale.mjs art/gen/<name>.png art/gen/<name>_m.png 20   # and 16 for `_s` — local, keeps transparency
node scripts/content-check.mjs art/gen/<name>.png [--icon] [--large] [--bone]
```

`sprite-snap` hardens alpha to 0/255, snaps every colour to the nearest kit colour (plus the
material tones you allow with `--extra`), merges the rarest colours until `--max-colours` remain, and
either centres the sprite on a fixed `--canvas` (icons) or trims and pads a transparent margin so
nothing touches the edge (figures). `sprite-scale` derives the smaller hotbar sizes by majority colour
— never use Retro Diffusion's `k_centroid_downscale` for that, it flattens transparency to black.
`content-check` is the acceptance test from `art/CONTENT-KIT.md` §8 — `--icon` lets a UI icon carry
up to 60 % highlight pixels (it sits in the dark slot and must read at 48 px), `--large` allows 16
colours for bosses, `--bone` relaxes the highlight rule for bone-coloured subjects. A take that
fails on READING (does not look like its subject) is not fixed by snapping: author it instead
(§1), do not keep rolling takes.

## 4. Place it and look at it

Icons: copy to `client/public/art/ui/<name>.png` (the kit scripts write both locations), add the
item id to `ICONS` in `client/src/game/itemIcon.ts`, write `_m` and `_s` too. Board / boss pieces:
the `art/manifest.json` row + `npm run art:build`. Then capture with the browser skill, at both
widths, in the real UI — not a preview strip alone:

- icon → the hotbar slot (`/preview?scene=hotbar` and the live hotbar) **and** the item modal, desktop + `--width 390`
- enemy / boss → inside its room on the live board (hero beside it for scale)
- animation → two or three frames apart, plus the console check

Save the captures the owner will judge under `client/public/art/<ticket>-*.png` and link them as full
`https://runecrawl-dev.matsv.me/art/...` URLs.

## 5. Log and ask

Add a row to `art/PROMPTS.md` (batch table of that track): sprite, recipe (style, size, palette,
references, seed), prompt, cost, result / lesson — for authored sprites the recipe is the script
name and the cost is 0 USD. Then stop and show the owner the ONE sprite: "here is the prototype in a
slot and in the modal, OK to do the family?". No family work before that answer. Record the verdict
in the ticket and `.daedalus/PROGRESS.md`; a rejected sprite stays in the log with the reason.

## Checklist (copy into the ticket)

- [ ] spec line in the ticket; cost estimated and stated
- [ ] reference fetched with `sprite-ref` (bosses / monsters) — in `art/ref/wiki/`, not committed
- [ ] take snapped (+ `sprite-scale` for `_m` / `_s`) + `content-check` PASS (or authored in a kit script)
- [ ] all sizes written, icon map / manifest updated, atlas rebuilt
- [ ] captures: real UI, desktop + 390 px, linked as full URLs
- [ ] `art/PROMPTS.md` row; owner's verdict recorded before the family
