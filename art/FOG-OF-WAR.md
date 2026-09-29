# Fog of war — layered animated fog with adjacent-room visibility (owner brief v2, 2026-09-29)

> Binding spec for the `fog-of-war-*` tickets. Rooms, gates, floors, walls, wear, content and maze generation
> are not touched; this adds a visibility model and two rendering layers on top of them. Supersedes the v1 brief
> (single "discovered / undiscovered" split) — see Status at the bottom for what ticket 0 already built.

## Visibility states (per grid cell, from game data — never decided by the renderer)

| state | when | rendering |
|---|---|---|
| **VISIBLE** | the team's current room | no fog, no veil: room, gates, content, enemies, rewards, labels fully visible |
| **ADJACENT** | an unvisited room joined to the current room by a corridor — you can see into it (owner, 2026-09-29: a room on the other side of a wall is not adjacent, it is REVEALED) | **no clouds**; a dark semi-opaque **veil** (≈ 55–75 %, configurable) — structure vaguely visible, contents not identifiable: "a room exists here, I cannot inspect it yet" |
| **REVEALED** | shown to the team (next to a room it visited) but not entered, and not next to the current room — added by the owner, 2026-09-29 | **no clouds**; the same veil, **darker** (`FOG.revealedOpacity` 0.82 vs 0.65): the room exists and its shape shows, but it is clearly further away than the neighbours; **content sprites (enemy, chest, key, stairs) and the label are not shown** — they fade out over `veilChangeMs` as the room leaves view and back in when it comes into view (owner, 2026-09-29) |
| **DISCOVERED** | visited before, not current, not adjacent | as today: visible (existing rules), no clouds |
| **HIDDEN** | grid positions the client knows nothing about (never shown to the team, or empty) | thick animated cloud / mist fog; geometry, contents, gate states, enemies, rewards not readable |

Data shape: `{ x, y, visibility: 'visible' | 'adjacent' | 'revealed' | 'discovered' | 'hidden' }` per cell (`fogCells()` in
`client/src/game/fog.ts`, pure, tested). Visibility logic stays out of the renderer.

## Cloud fog (HIDDEN)

- Must read as **moving tomb mist / dark clouds**, not a dark overlay: several overlapping cloud / mist sprites or
  seamless textures with soft irregular shapes; slow horizontal and slightly vertical drift; layers at different
  speeds; subtle opacity variation. It visibly moves while the player stands still.
- **Composition:** back layer slow + lower opacity, middle layer medium, front cloud layer denser and more visible;
  layers overlap so nothing looks tiled. Adjacent rooms never get these layers.
- **Palette:** dark grey, charcoal, dusty brown, muted desaturated tones from the tomb palette (`#1e1712`,
  `#2c1f10`, `#3b2f1f`, `#4a4236`, `#5f4828` family). No bright white, no flat black rectangles, no uniform
  opacity blocks, no square tiles per room, no smooth high-res smoke, no fast particles, no flashing / pulsing.
- **Pixel-art:** pixel-art cloud / mist textures, nearest-neighbour, apparent pixel scale compatible with the room
  tiles (authored ½, shown ×2, like the kit).
- **Continuous:** visibility is per cell, but the cloud mass blends across hidden cells (mask over hidden cells +
  the gaps between them, irregular edge); adjacent hidden cells look like one moving mass; hidden room shapes are
  not readable from the fog's boundary.

## Veil (ADJACENT, REVEALED)

A separate simple overlay: dark transparent tint in the tomb palette, no animation, opacity configurable
(≈ 0.55–0.75). Structure faintly visible, contents unreadable. Corridors leading into an adjacent room are visible
but dimmed by the veil near the destination. REVEALED rooms get the same veil at `FOG.revealedOpacity` (darker), with the
near half of their corridors darkened the same way.

## Corridors

VISIBLE corridor (between current and a discovered / adjacent room): visible (dimmed by the veil at the adjacent
end). Corridor into HIDDEN space (e.g. from a discovered room toward a known-but-not-adjacent room): disappears
into the cloud fog — the cloud mask covers the far half of the gap; corridor geometry must never reveal hidden
layout.

## Transitions (must never delay game logic)

| change | effect | duration (configurable) |
|---|---|---|
| HIDDEN → ADJACENT (new neighbour after a move) | clouds drift / fade away, the veil remains underneath | 300–700 ms |
| ADJACENT → VISIBLE (moved into it) | veil fades out, room fully revealed | 200–500 ms |
| REVEALED ↔ ADJACENT (step next to / away from a shown room) | the veil lightens / darkens, no mist | `veilChangeMs` (700) |
| VISIBLE → DISCOVERED, ADJACENT → HIDDEN / DISCOVERED | per the existing rules, smooth (clouds fade in over a room that drops out of the adjacent ring) | same |

## Layers (dedicated visibility layers, room sprites untouched)

environment → decorations → content / enemies → **adjacent-room veil** → **animated fog clouds** → UI
(frames, tokens, chrome).

## Configuration (`FOG` in `client/src/game/fog.ts`, the only place)

cloud opacity · cloud animation speed · cloud layer count · cloud drift amount · cloud tint · veil opacity ·
veil tint · hidden→adjacent transition duration · adjacent→visible transition duration.

### Agreed values (owner, 2026-09-29, after walking the live board)

| `FOG` key | value |
|---|---|
| `cloudOpacity` | 1 |
| `cloudTones` | `#1e1712` `#271e16` `#33291d` `#4a4236` `#3b2f1f` (tomb browns) |
| `cloudSpeed` | 10 px/s (body at ⅓) |
| `cloudDrift` | 0.55 |
| `cloudSoftness` | 64 px |
| `cloudPuffCut` | 0.473 |
| `cloudPixel` | 4 px |
| `cloudFps` / `transitionFps` | 12 / 20 |
| `cloudClearance` | 8 px |
| `veilOpacity` (adjacent) | 0.65 |
| `revealedOpacity` (revealed) | 0.82 |
| `veilTint` | `#1e1712` |
| `hiddenToAdjacentMs` / `adjacentToVisibleMs` / `veilChangeMs` | 650 / 350 / 700 |

Criterion 4 is settled by these values: the neighbour's sprite and label stay readable under the 0.65 veil, which the owner accepted.

## Acceptance criteria (the epic)

1. Current room fully visible, no fog or veil. 2. Adjacent rooms have no animated clouds. 3. Adjacent rooms carry
a dark semi-opaque veil. 4. Adjacent contents cannot be clearly identified. 5. Non-adjacent unexplored rooms are
covered by visibly animated cloud fog. 6. The fog resembles moving mist, not a static overlay. 7. Several cloud
layers move subtly at different speeds. 8. Unexplored regions form one continuous mass, not square tiles. 9.
Hidden → adjacent: clouds animate away leaving the veil. 10. Adjacent → current: the veil fades. 11. Corridors obey
the same rules. 12. Nothing hidden can be read through the clouds. 13. Everything configurable centrally. 14.
Performant across the full 7 × 7. 15. Existing assets unmodified.

### Checked on the live board (ticket 5, 2026-09-29)

`/` with the seeded dev event, logged in through the dev `login-as` route, moves made through the admin state endpoint
so every change arrived as a real WebSocket nudge → `refresh()` → redraw (115 ms from the request to the redraw).
Captures: `/art/fog-live-settled.png` (current room, veiled neighbour, the mist), `/art/fog-live-retreat.png` (200 ms
into hidden → adjacent), `/art/fog-live-close.png` (300 ms into a room going back under the mist), `/art/fog-live-reveal.png`
(admin reveal-all).

| # | criterion | result | evidence |
|---|---|---|---|
| 1 | current room clear | ✅ | live-settled; `fogCells` test |
| 2 | no clouds on adjacent rooms | ✅ | live-settled; the field cuts rooms out + `cloudClearance` |
| 3 | adjacent rooms veiled | ✅ | live-settled; `veilRects` tests |
| 4 | adjacent contents not clearly identifiable | ✅ owner | at `veilOpacity` 0.65 the enemy sprite and the label are still readable (labels kept on purpose in ticket 1); raise toward 0.75 if the sprite must go unreadable |
| 5 | unexplored rooms under animated clouds | ✅ | live-settled, `/art/fog-drift-t0|t2.png` |
| 6 | reads as moving mist | ✅ | owner approved v3 (tickets 3 + 4) |
| 7 | layers at different speeds | ✅ | back puffs / front puffs / edge drift at ⅓ / 1× `cloudSpeed`; the v1 "layer count" knob became the fixed two-puff-layer mass of v3 |
| 8 | one continuous mass | ✅ | whole-plate view on `/`, `/art/fog-mass-c.png` |
| 9 | hidden → adjacent: clouds retreat, veil stays | ✅ | live-retreat |
| 10 | adjacent → current: veil fades | ✅ | the fade starts from the real update (`fades` = 1 after the nudge) |
| 11 | corridors obey the rules | ✅ | live-close / live-settled: the corridor into a hidden room ends in the mist halfway; `veilRects` corridor tests |
| 12 | nothing hidden readable | ✅ | hidden cells are not drawn at all (no sprites, labels, tokens or markers under the mist) |
| 13 | configurable centrally | ✅ | `FOG` in `fog.ts` (the owner's puff-gap tweak moved in as `cloudPuffCut`) |
| 14 | performant on a full 7 × 7 | ✅ | 58 fps on the canvas renderer (no WebGL in the dev browser), ~9 ms per mist redraw at 12 fps |
| 15 | existing assets unmodified | ✅ | no kit / content PNG touched by the fog tickets |

Admin reveal-all: every room counts as known, so every room is DISCOVERED (the current one VISIBLE), no veil; only
empty grid positions keep the mist; toggling it morphs the mass like any other change (test in `fog.test.ts`).

## Test scenarios (`/preview?scene=fog-*`)

A. current room with four adjacent rooms: centre clear, N/E/S/W veiled, everything beyond in animated clouds ·
B. a scripted walk (`/preview?scene=fog-b`, one step every 3 s): the room entered clears, its new neighbours switch clouds → veil, rooms left behind go back under the mist ·
C. large unexplored region: clouds move continuously across cells, no grid boundaries · D. corridor into a hidden
region disappears into the clouds · E. transitions hidden → adjacent and adjacent → visible are smooth and readable.

## Status

- **Ticket 0 (v1 brief, 2026-09-29):** `fog.ts` (`fogCells`, `fogRects`, `FOG` config, tests), a fog layer above rooms +
  contents / below the UI, unknown cells no longer drawn, scenes `fog-a|b|d|e` as a flat opaque cover. Ticket 1 of
  the v2 plan replaces its two-state model with the four states above and adds the veil layer.
- **Ticket 1 (2026-09-29):** four-state model live — `fogCells(layout, currentRoom)`, `veilRects()`, `cloudRects()`;
  veil layer + cloud layer (still a flat charcoal cover) above contents / below UI; hidden cells not drawn; rooms and
  corridors drawn plain, all darkening comes from the two layers. Scenes `fog-a` (centre + four veiled neighbours,
  known rooms two steps out under the clouds), `fog-c` (corner room, large hidden mass), `fog-d` (corridor from a
  discovered room into a hidden known room vanishes mid-gap). Open question for the owner: the veiled rooms still
  show their label and "?" under the veil (faint); if labels must stay readable, they move above the veil.
- **2026-09-29 (owner):** the veil replaces the '?' marker on unvisited rooms — the marker is no longer drawn.
- **Ticket 2 (2026-09-29):** cloud mist live — `scripts/fog-kit.mjs` authors three seamless tiles (128 / 192 / 96 authored px,
  charcoal → dusty-brown tones, hard alpha) into `client/public/fog/`; `loadArt()` loads them as repeat / nearest
  textures; `cloudFog()` in `PixiBoard.tsx` stacks an opaque base + `FOG.cloudLayers` `TilingSprite`s masked to the hidden
  cells, and a ticker drifts them at 0.5× / 1× / 1.7× `FOG.cloudSpeed` with a slow vertical roll and a ±6 % alpha swell.
  61 fps over a full hidden 7 × 7. Captures `/art/fog-clouds-t0.png`, `-t2.png`, `-x2.png`. **Superseded the same day** (owner: not
  cloud-like enough — it read as a dark layer with per-room squares); tiles and `scripts/fog-kit.mjs` retired.
- **Owner brief v3 (2026-09-29) — one continuous mist mass.** All connected hidden rooms under ONE cloud bank: dense body that hides
  everything, soft irregular cloud-like edges, motion mainly on the edges (drift, curl), the body slower; never a square per room,
  tile boundaries, semi-transparent black rectangles or sparse smoke particles; adjacent rooms keep only the veil; revealing rooms
  makes the mass retreat and reshape.
- **Ticket 3 + 4 (2026-09-29), approved by the owner:** `fogField()` (hidden cells + gaps, blurred by `cloudSoftness`, rooms that
  are not hidden cut out) → `fogMist.ts`: thresholded against domain-warped noise on the CPU, 4 px mist pixels, dome noise for a
  puffy edge and two stacked puff layers with lit tops (tones `cloudTones`), outward bulges capped so the mist never reaches a room,
  8 fps (20 fps in a transition). The same code runs on the WebGL and the canvas renderer (the headless browser has no WebGL, so a
  shader could not be verified — and players without WebGL would see no fog). Transitions: field morph with per-pixel timing
  (`hiddenToAdjacentMs`), veil fade (`adjacentToVisibleMs`), rooms leaving the ring fade under the closing mist. Veil = the adjacent
  room + the near half of its corridors only. Captures `/art/fog-mass-a|c|d|x2.png`, `/art/fog-drift-t0|t2.png`,
  `/art/fog-retreat.png`; scene B = `/preview?scene=fog-b`.
- **Ticket 5 (2026-09-29):** integration checked on the live board (table above); no renderer changes were needed. `LOBE_CUT` moved
  into `FOG` as `cloudPuffCut`; reveal-all pinned by a test; layering table in `art/ROOM-KIT.md`. Open with the owner: the veil
  strength (criterion 4) and sign-off on the `FOG` values.
- **Ticket 6 (2026-09-29, owner): REVEALED.** Rooms the team has been shown but not entered no longer go under the mist when they
  leave the adjacent ring: a darker veil (`FOG.revealedOpacity` 0.82) instead, labels kept; the mist only covers positions the client
  knows nothing about. The veil is one piece per room (`veilPieces()`), tweened from its old to its new darkness over
  `adjacentToVisibleMs` (lifts off the room entered, darkens / lightens as a room leaves / joins the ring). Since the server only sends
  edges between rooms the client knows, a corridor now always ends at a drawn room (criterion 11's "corridor into the mist" case no
  longer occurs on the real board). Capture `/art/fog-revealed.png`.
- **Ticket 5 closed (2026-09-29):** the owner approved the mist after walking the board; the values above are final. Fog epic done.
- **Fix (2026-09-29, owner):** a room beside the current one but behind a wall stayed lit (adjacency was the four grid
  neighbours) → ADJACENT now needs a corridor to the current room. The darkening "flickered": every redraw rebuilt the veil and
  restarted its tween from the previous state's full value (two refreshes per move, quick successive moves) → each room's veil
  tween now lives in the scene across redraws and a change starts from the value on screen; darkening / lightening takes
  `veilChangeMs` (700 ms) instead of 350. Capture `/art/fog-walled.png`.
- **2026-09-29 (owner):** content sprites disappear from rooms out of view (REVEALED): `contentAlpha()` in `fog.ts`, the sprites of a room sit in their own container whose alpha tweens like the veil (`scene.fog.shows`). Labels stay. Capture `/art/fog-content-gone.png`.
- **2026-09-29 (owner):** the label goes too: a room out of view shows only its shape under the darker veil.
- **2026-09-29 (owner):** the text board's "Known rooms" list follows the same rule: only visited rooms and rooms joined to the current one by a corridor are named.
