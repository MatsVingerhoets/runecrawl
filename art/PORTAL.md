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

Cool **blue / cyan · violet · teal** with desaturated glow accents; optional pale near-white highlight (a few pixels at
the brightest frame), muted magenta or soft turquoise as a secondary accent. No rainbow, no harsh neon, no theme colours
(sandstone, moss, crimson), nothing so dark it turns muddy on a dark floor. The palette is fixed per portal and listed
in `scripts/portal-kit.mjs` once the concept is approved; outlines stay a dark neutral so it sits on every floor.

## Structure (layers, so it can be reused and later recoloured)

| layer | what | animated |
|---|---|---|
| 1 ground contact | a thin dark ring / soft contact shadow on the floor — anchors it, never a drop shadow across the room | no |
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

## Test scenes (ticket 2)

`/preview?scene=portal`: the portal in (1) the ToA kit room, (2) a CoX-toned and (3) a ToB-toned test room (the kit
room recoloured to those themes' tones — stand-ins until those dungeons get their own kits), each at 1× and 2×, plus a
token and a label next to it. Judge readability, palette fit, animation clarity, neutrality, "same game".

## Process rule

ONE base concept first (idle state), placed and judged, revised, approved — only then variants or extra states
(activation, deactivation, disabled, hover). Never several unrelated portal styles at once.

## Status

- 2026-09-30 — brief recorded; tickets `portal-00…04`.
- 2026-09-30 — owner: the portal stands in the middle of the room (floor centre).
