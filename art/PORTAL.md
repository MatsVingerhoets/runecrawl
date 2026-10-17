# Portal — reusable animated teleport sprite (owner brief, 2026-09-30)

> Binding for the `portal-*` tickets. One portal, reused in every dungeon type (ToA sandstone today; CoX and ToB
> themes exist in `THEMES`). Unlike room content it is **not** drawn to the tomb palette — it must be theme-neutral —
> but it keeps the game's pixel-art rules. Replaces the Egyptian-only `boss-teleport-04`.

## It must read as

A magical **teleport / traversal point**: active, interactable, alive — at gameplay scale, on any dungeon floor.

## Keep (from the room kit)

Strict top-down orthographic, authored ½ and shown ×2 (nearest), clear pixel structure, a readable silhouette,
consistent scale with room content, clean loops. It sits **on the ground plane** in the room's content area.

## Not

Photorealistic, smooth / high-res, sci-fi, tied to one biome (no Egyptian, icy, forest or demonic motifs), cluttered,
room-dominating, flashing / strobing, many particles, fast or chaotic motion, anything that hides tokens or labels.

## Palette (magical, but muted)

**Purple / magenta** (owner, 2026-09-30: "more purple / magenta" — the first concept was blue / teal): deep violet →
purple → muted magenta, one pale lilac highlight (a few pixels at the brightest frame), desaturated glow accents. No rainbow, no harsh neon, no theme colours
(sandstone, moss, crimson), nothing so dark it turns muddy on a dark floor. The palette is fixed per portal and listed
in `scripts/portal-kit.mjs` once the concept is approved; outlines stay a dark neutral so it sits on every floor.

## Structure (layers, so it can be reused and later recoloured)

| layer | what | animated |
|---|---|---|
| 1 shadow | a soft oval on the floor under the portal (owner: it floats) — shrinks and fades as the portal rises, darkens as it sinks | with the float |
| 2 base ring | the portal's rim (a neutral magical ring: runes / notches that are not any culture's script) | slow rotation or rune shimmer |
| 3 centre | the swirling energy of the opening | the main loop |
| 4 glow (optional) | a few semi-transparent pixels just outside the rim | gentle pulse |

## Size and timing (proposal, confirmed on the concept)

- Footprint ≈ **48 × 48 screen (24 × 24 authored)**: about the size of the room's primary object (chest / entrance), so
  it reads without dominating a 160 room.
- **Placement (owner, 2026-09-30): in the middle of the room** — centred on the centre of the floor (cell (80, 84):
  the floor is x 16–144, y 24–144), not bottom-anchored on the primary contact point like a chest. A portal room shows
  the portal as its one subject; tokens may stand on / in front of it, the label keeps its band below. In the boss room
  the return teleport stands in the middle of that room the same way (on the path, between the pillars).
- Centre loop: **8 frames at 8 fps (1 s)**; ring: 8 frames at 4 fps or a slower independent cycle; glow: ping-pong.
  Loops must be seamless (last frame → first without a jump).

## Concept 1 (portal-01, 2026-09-30)

`scripts/portal-kit.mjs` → `portal_01_f00…f15`: **28 × 28 authored = 56 × 56 on screen** (a 48-px ring + 4 px of glow),
**16 frames at 8 fps = a 2-s loop**. Layers composited per frame: contact ring (semi-transparent `#120f1f`), rune ring
(`#5a3f78`, lit `#7a5a9e`, shade `#3f2b58`, outline `#1c1026`, eight notches `#b05fb8` → `#d78ad6` → `#f0cdef` as a
light travels once around per loop), a two-armed spiral centre (`#2a1245 #44206a #652c8c #8c3fa3 #b862b8 #e7b3e2`,
ordered dither, half a turn per 8 frames = seamless), a breathing glow (`#a64fb0`, semi-transparent, 2 px). Centred at (80, 74)
in a cell (`PORTAL_CENTRE`, `portalPart()`), drawn inside the room's content so fog rules apply; a room gets it through
`RoomView.portal` (not sent by the server yet). First take was too dark (read as a dark hole) → swirl and rim lifted a
step. Captures `/art/portal-01.png` (1.4×), `/art/portal-01-x4.png`, `/art/portal-01-frames.png` (all 16 frames on the
ToA floor tone); live: `/preview?scene=portal`.

## Test scenes (ticket 2)

`/preview?scene=portal`: the portal in (1) the ToA kit room, (2) a CoX-toned and (3) a ToB-toned test room (the kit
room recoloured to those themes' tones — stand-ins until those dungeons get their own kits), each at 1× and 2×, plus a
token and a label next to it. Judge readability, palette fit, animation clarity, neutrality, "same game".

### Result (portal-02, 2026-09-30)

Scene built (`/preview?scene=portal` draws all three labyrinths; the CoX / ToB rooms are the ToA kit under a stand-in
multiply tint, `KIT_TINT` in `PixiBoard.tsx`, never applied to content or the portal). Captures `/art/portal-02-toa.png`,
`-cox.png`, `-tob.png` (1.5×), `/art/portal-02-overview.png`.

| brief criterion | ToA | CoX stand-in | ToB stand-in |
|---|---|---|---|
| 3 not tied to one theme | ✅ rune ring, no motifs | ✅ | ✅ |
| 4 fits 3 environments | ✅ | ✅ strongest contrast | ✅ nearest in hue, still separate (cool purple vs warm brick) |
| 7 readable at gameplay scale | ✅ | ✅ | ✅ |
| 8 does not overpower the room | ✅ chest-sized, token + label clear | ✅ | ✅ |
| 9 distinct from props / floor | ✅ the only cool, glowing object | ✅ | ✅ |

No per-theme fixes were needed. (In this 1-row test scene the boss room overhangs the plate, which is sized for a 7-row
grid — a scene artefact only.)

## Process rule

ONE base concept first (idle state), placed and judged, revised, approved — only then variants or extra states
(activation, deactivation, disabled, hover). Never several unrelated portal styles at once.

## Status

- 2026-09-30 — brief recorded; tickets `portal-00…04`.
- 2026-09-30 — owner: the portal stands in the middle of the room (floor centre).
- 2026-09-30 — concept 1 authored and placed in a ToA room; awaiting the owner's verdict before any variant or the 3-dungeon test.
- 2026-09-30 — owner: recoloured to purple / magenta (from blue / teal); shapes and timing unchanged.
- 2026-09-30 — portal-02: tested in ToA + CoX / ToB stand-in rooms, all criteria met without changes; awaiting the owner.
- 2026-09-30 — owner: the portal floats up and down with a shadow under it that shows the movement → it rises 0–3 authored px (0–6 on screen, eased) once per 2-s loop over a fixed oval shadow on the floor that shrinks / fades when high; the contact ring is replaced by that shadow; the swirl's dither rides with the portal (no shimmer). Frames now 28 × 34 authored = 56 × 68 on screen, ring centre at rest `PORTAL_REST` (28, 34). Captures [frames](https://runecrawl-dev.matsv.me/art/portal-01-frames.png), [close-up](https://runecrawl-dev.matsv.me/art/portal-03-float-x4.png).
- 2026-09-30 — owner: "make the animation a bit smoother" → **32 frames at 16 fps** (still a 2-s loop); the float moves in whole screen px (0 → 6 → 0, 1-px steps instead of 2) — frames are baked at screen size (56 × 68, manifest scale 1: ring and shadow authored ½ and doubled, then the ring shifted up); the swirl turns half a turn per 16 frames; the rune light moves in finer steps with a trailing afterglow; the shadow shrinks / fades per screen px. Frames: [all 32](https://runecrawl-dev.matsv.me/art/portal-01-frames.png).
- 2026-09-30 — owner approved the smoother float ("thats so fucking cool!"). Base portal (idle) final; next portal-03.
- 2026-10-16 — **Ancient Portal (room-types-16), candidate 1:** the same portal (shape, float, 32-frame loop) in weathered grey stone with jade runes and a jade swirl (`ANCIENT` in `scripts/portal-kit.mjs`, `node scripts/portal-kit.mjs ancient` → `portal_ancient_f00…f31`), so it never reads as the boss teleport's purple. Drawn in every room whose kind the team knows to be an Ancient Portal (`ANCIENT_PORTAL_FRAMES`). Side by side with the boss portal: [capture](https://runecrawl-dev.matsv.me/art/ancient-portal-01-vs-boss.png). Awaiting the owner; a sleeping (not yet woken) state comes only after the base is approved.
- 2026-10-16 — owner: "thats sick, can you change their color matching the board?" → **one colour per board theme**, the grey stone ring kept: ToA brownish (umber → amber → pale sand), CoX the jade of candidate 1, ToB a somewhat dark red (near-black → blood red → pale rose). `ANCIENT.<theme>` in `scripts/portal-kit.mjs` (`ancient-<toa|cox|tob>` → `portal_ancient_<theme>_f00…f31`), the renderer picks by the labyrinth's theme (`ANCIENT_PORTAL_FRAMES[theme]`). [All three](https://runecrawl-dev.matsv.me/art/ancient-portals-per-board.png); preview `&portal=<id>` makes a task-free room a portal (the dev sewers have none). **APPROVED 2026-10-17** (owner: "yea theyre nice").
