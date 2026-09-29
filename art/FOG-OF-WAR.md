# Fog of war — animated fog over unexplored cells (owner brief, 2026-09-29)

> Binding spec for the `fog-of-war-*` tickets. The maze, rooms, gates, floors, walls, wear and content are
> not touched by this work; it adds a visibility model and one rendering layer on top of them.

## Visibility model

Every grid cell of a 7 × 7 labyrinth has a visibility state that comes from **game data, never from the
renderer** (`mazeLayout()` already computes it from the team's view):

| state | today (`FogState`) | fog layer |
|---|---|---|
| **UNDISCOVERED** | `unknown` — the client has not been sent the room | fully covered by animated fog; nothing underneath can be inferred (no room, doors, gates, corridors, content, wear) |
| **DISCOVERED** | `visited` | no fog |
| (optional third) PREVIOUSLY_DISCOVERED / NOT_CURRENTLY_VISIBLE | `known` — sent to the client (adjacent to a visited room) but not visited | no fog; the existing darker tint (`FOG_DIM.known`) is that overlay. Keep the model so a state can be added without touching the fog renderer |

Cells are described as `{ x, y, discovered }` per labyrinth (or the enum above); the fog renderer only reads that
list. Corridors: a corridor is drawn only when an end is discovered; a corridor from a discovered room into an
undiscovered cell must vanish into the fog — no corridor fragment may poke into a fogged cell.

## Visual direction

- Retro pixel-art, same pixel scale as the rooms (authored at half size, nearest-neighbour, no smooth
  high-resolution smoke), dark and atmospheric: drifting dust / tomb mist in **muted charcoal, dark brown,
  dusty grey**, desaturated, inside the tomb palette (`art/CONTENT-KIT.md` §3 tones such as `#2c1f10`,
  `#3b2f1f`, `#4a4236`, `#5f4828`). No bright white clouds, no volumetric 3D smoke, no modern particle look.
- Coverage is opaque enough that nothing underneath reads; the fog visually separates unexplored space from
  discovered rooms.
- **One continuous fog**, not 49 square tiles: the visual fog overlaps / softens cell boundaries so adjacent
  unexplored cells merge and the shape of hidden rooms is not readable from the fog's edges.

## Animation

- Subtle, continuous, slow: horizontal drift, a small rolling / waving motion, slight opacity change, two or
  three low-opacity layers at different speeds, optional looping noise distortion. Nothing fast, no pulsing, no
  flashing, no transparency that reveals rooms, no visual noise.
- **Reveal:** when a cell becomes discovered its fog clears with a short fade / drift-away (≈ 300–800 ms). The
  room is usable immediately per game logic; the transition never delays gameplay.

## Implementation

- A dedicated PixiJS layer above environment → decorations → content / enemies, below UI (tokens, frames, labels
  that belong to the UI layer stay above it). The fog never modifies the room sprites.
- Prefer reusable pixel-art fog textures, tiling sprites, masks, shader / noise-based movement, a small number of
  animated layers. No per-cell particle emitters. Must stay smooth across the whole 7 × 7 maze (and three
  labyrinths once CoX / ToB return).
- **Configuration in one place** (`client/src/game/fog.ts`): opacity, animation speed, tint / colour, reveal
  duration, noise / drift strength, number of layers. Nothing hardcoded in the renderer.

## Acceptance criteria (the epic)

1. Undiscovered rooms are completely obscured; no content, gates, wear, corridors or room types are visible.
2. Discovered rooms display normally. 3. The fog animates continuously and subtly, in the pixel-art style.
4. Adjacent unexplored cells blend into one continuous fog; cell boundaries are not obvious.
5. Corridors into unexplored areas are hidden. 6. Revealing a room plays a short clearing transition that does
not block game logic. 7. Fog is its own layer, driven by data, configured centrally, performant over the maze.

## Test scenarios (dev demo layouts, `/preview?scene=fog-*`)

A. one discovered room surrounded by unexplored rooms · B. several adjacent discovered rooms forming a path ·
C. a room revealing while the clearing animation plays · D. an unexplored room joined by a corridor (the corridor
disappears into the fog) · E. a large contiguous unexplored region (continuity check) · F. several rooms revealing
in sequence (animation + performance).

## Status

- **Ticket 0 (2026-09-29):** visibility model in `client/src/game/fog.ts` (`visibilityOf`, `fogCells`, `fogRects`, `FOG`
  config), fog layer in `PixiBoard.tsx` above rooms + contents and below the UI, unknown cells no longer drawn at
  all; the cover is a flat opaque fill for now (the fog art and motion come with ticket 1). Scenes A, B, D, E:
  `/preview?scene=fog-a` … — captures `/art/fog-scene-a.png` … Note on D: the server only sends an edge between two
  visible rooms, so a corridor never leads into an undiscovered cell; the corridor to a known-but-unvisited room
  stays visible because that room is the (unfogged) third state.

