# Board HD — the board in the detailed item style (Epic, owner 2026-10-11)

> Binding for every board asset of the **ToA labyrinth** (The Sunken Tombs) from 2026-10-11 on.
> It REPLACES the density, palette and "restrained detail" rules of `ROOM-KIT.md` §Palette and
> `CONTENT-KIT.md` §2–4; their geometry, placement and naming rules still hold.
> Tickets `board-hd-00…09`. Prompts and verdicts go to `art/PROMPTS.md` batch 17.

## Why

The item icons (Retro Diffusion Pro 48×48, own material colours, 3–4 tones, highlights, bold
outline) are about twice as fine and much richer than the board (authored at half size, one
shared list of 29 browns, "no highlights"). Owner: "now I would like the map tiles and other
stuff to follow the newer more detailed style."

## Owner's answers (2026-10-11)

1. **Finer pixels:** the board moves to the items' pixel density.
2. **A bit quieter than the icons**, so the room never distracts from what is in it.
3. **Only the ToA labyrinth** this round (the other two keep using the kit with their tint until their own round).
4. **Budget ~$15** for the round (balance $14.13 at the start).
5. No reference image: the style below is read from the owner's earlier picks.

## The owner's taste, read from earlier choices

| What the owner picked or rejected | So the board does |
|---|---|
| Hotbar: rough chunky chipped blocks ("i like A more") over a clean colonnade, and again ("i like A tbh") over smooth dressed slabs | **rough, hand-cut, chipped stone blocks**, never smooth slabs or clean architecture |
| Floor: "a bit darker, it's a dungeon", then "a bit busy" | **dark warm floor, low contrast**; walls carry the detail |
| Wall band "too heavy" (32 → 24 px) | walls stay **thin bands**; the room is mostly floor |
| "the room and content should stay lit completely, no 40 % fade" | **evenly lit**, no vignette or dark corners baked in |
| Items "all look too brown / alike … more character, easily separated" | content keeps **its own material colours**; the board stays the warm brown stage behind it |
| Chest "add some gold details"; keys "look fabulous"; protections "oh man they look good" | **worn gold as the accent** on special pieces, small and deliberate |
| Painted whole rooms, puddles, clutter rejected; "one part at a time" | **modular parts**, one per generation, no props, no scenes |
| Boss back wall "ooh i like"; slow door ("drag out the drama") | the **boss room may be richer** than a normal room — it is the climax |
| "everything can be a bit bigger"; 48-px icons liked most | readable at the real zoom; judged at **1920 × 950 and 1280** |
| Portal "more purple / magenta" | saturated colour is **reserved for magic** (portal, glows), never stone |

## Pyramid identity (owner 2026-10-11: "we still need to make sure it looks like a pyramid styled dungeon")

The floor stays quiet; the Egyptian / pyramid-tomb character lives in the walls and content:
- **Top wall band:** sandstone blocks with a carved strip of hieroglyphs (eye, ankh, scarab, birds, reeds), faded teal / red paint in the carvings, a thin worn-gold trim.
- **Side + bottom walls, corners:** the same sandstone blocks. ~~Corners as lotus pillars~~ rejected (owner 2026-10-11): a pillar split over the top and bottom corners reads as one pillar torn in two. **Rule: every ornament must be complete inside ONE kit piece; judge each wall as a whole column / row, not each piece alone.** The side walls carry doorways, so no full-height pillar either.
- **Doorways:** the opening stays the plain strip; the gate carries the state (round 7, 2026-10-13, `ROOM-KIT.md` §Doorways). All pieces are cut out of the owner's RD render at its drawn-pixel grid (the render is at board density); rounds 1–6 (authored, or the frontal gate across the corridor) were rejected and removed / retired.
- **Gates:** north / south as the render shows them — closed = the render's gate face-on in the corridor mouth (`gate_north_01`, `GATE_FACE`), open = the swung leaf in the room; sides top-down — closed = the door's top part only (`gate_top_side_01` in the wall line), open = the leaf swung into the room (`gate_open_<side>_01`). Dev preview only until approved.
- **Content:** entrance as a pyramid doorway, chest with gold trim, scarab / ankh accents.

## 1. Density

- **Authored at 1×**: one art pixel = one screen pixel at board zoom 1 (was 2×2). The cell is
  160 × 160 art px; every size in `ROOM-KIT.md` §Grid stays the same in **screen** px and is now
  also the **file** size (floor 128 × 128, top wall 128 × 24, side walls 16 × 120 …).
- `art/manifest.json` entries get `scale: 1`; the renderer, the room assembler, placement and
  the 7 × 7 / 6 × 8 / 10 × 5 layouts do not change.
- Minimum feature 2 px; 1-px lines only for outlines, mortar joints and carving lines.

## 2. Three loudness layers (answer 2: quieter than the icons)

| layer | parts | detail | contrast | light | outline |
|---|---|---|---|---|---|
| **floor** — quietest | floor tiles, door/corridor floor | big worn slabs, soft chips, faint sand; no symbols | lowest: tones within a narrow band, no highlight pixels | flat | none |
| **walls** — middle | top band, sides, bottom, corners | rough chipped blocks, carved band on the top wall with faint hieroglyphs | medium: 3–4 tones per material | soft from the top-left (lit top edges) | dark-brown 1–2 px base line where wall meets floor |
| **content** — loudest | entrance, chest, key, enemies, boss pieces, portal | item-icon level: character, own materials | full: 3–4 tones per material + highlights | top-left, like the icons | bold dark outline, as the icons |

A room must read as **"stage, then actor"**: at a glance the eye lands on the content and the
heroes, never on the floor.

## 3. Colour

- No fixed palette list any more (it is what made everything brown). **Materials** instead:
  sandstone warm brown (floor darker than walls), dark mortar `≈#2c1f10`, worn gold accent,
  faded teal / faded red only inside carvings (tiny).
- The board stays **warm, dark and desaturated**; the mood reference is the approved
  `floor_base_01` (mean luminance ≈ 84). No pure black, no pure white.
- Content uses its own material colours (as the item palette does).
- Magic keeps the saturated purple / magenta of the portal; nothing else on the board is saturated.

## 4. Generation recipe

- `rd_pro__default` ($0.18 a take); width/height = the file size above (≤ 256).
- **No `tile_x` + `tile_y` at 128×128**: RD Pro returns a small tile inside a grey frame with red
  pseudo-text (batch 17 takes a–d, $0.72 lost). At 1× nothing needs to tile: a room's floor is one
  128×120 piece, and the strips are as long as the room. (`tile_x` alone worked on the 46-px hotbar.)
- Quiet parts (floor, walls): **prompt expansion OFF** (it adds props); content: ON, like the icons.
- Every part after the floor gets the **approved floor (and walls) as `reference_images`**, so
  the set stays one family.
- **RD output is final** (owner rule): no recolouring, contrast pulls, snapping or redraws — the
  only allowed step is white → transparent. A wrong take means a better prompt and a new take.
  (So "quieter" must come from the prompt: "low contrast", "soft", "calm", "no highlights".)
- Door pieces and corridors are **cut from the approved floor** (a crop, no pixel changed), as now.
- Estimate first; 1–2 takes per part; every take logged in `art/PROMPTS.md` batch 17.

## 5. Order (one part at a time, each approved in a real room)

| # | ticket | part(s) | takes | est. |
|---|---|---|---|---|
| 0 | `board-hd-00` | this spec | — | $0 |
| 1 | `board-hd-01` | floor tile (+1 variant after approval) | 2 + 1 | $0.54 |
| 2 | `board-hd-02` | top wall band (carved) | 2 | $0.36 |
| 3 | `board-hd-03` | side walls, bottom wall, 4 corners | 3 | $0.54 |
| 4 | `board-hd-04` | door pieces + corridors (cut from the floor — done under board-hd-01); gates: removed 2026-10-13, fresh start pending | 2 | $0.36 |
| 5 | `board-hd-05` | rubble / wear: redo (owner 2026-10-17), a small generated set | 2–3 | $0.54 |
| 6 | `board-hd-06` | content: **all** content sprites (owner 2026-10-17) — entrance, chest closed + open, mimic, key, enemies, special-room art | 6 | $1.08 |
| 7 | `board-hd-07` | boss room: back wall, corners, path, dais, pillars, braziers | 6–8 | $1.44 |
| 8 | `board-hd-08` | boss door frames + Warden + portal (animations: priced separately first) | — | quote |
| 10 | `board-hd-10` | floors redone (owner 2026-10-17; scope: ToA only or per board, to agree) | — | quote |
| 9 | `board-hd-09` | cleanup: old half-size parts out, docs, captures at 1920 + 1280 | — | $0 |

Static parts ≈ **$5–6**; the animated pieces (#8) are quoted on their own before anything is spent.

## 6. Review loop (every part)

1. Estimate + generate 1–2 takes.
2. Show each take **in a real room on the board** next to the current look, at 1920 × 950
   (and 1280), not as a loose sprite — the owner judges in place.
3. Owner picks (or asks for another take) → install untouched → next part.
