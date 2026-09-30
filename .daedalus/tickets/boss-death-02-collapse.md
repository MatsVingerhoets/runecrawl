---
title: Refine the Warden's death: a heavy collapse, then a crumble
status: doing
created: 2026-09-30
updated: 2026-09-30
---

Owner brief, 2026-09-30: "ancient stone guardian collapsing under its own weight, not enemy disintegrating". The first crumble (every block released at random) read as loose fragments / sprite deletion. The boss must stay recognizable for the first half, collapse visibly, break into a few large sections, and only then crumble into small debris that falls mostly straight down, ending as a small rubble pile. Flows into the orb / hidden-door sequence (`boss-exit-door-02`).

Phases (brief): hit-stop / stagger 100–200 ms → collapse 300–500 ms (posture drops, upper body lowers, silhouette compresses, heavy) → structural break 250–400 ms (larger sections crack / separate: shoulders, arms; core silhouette intact) → crumble 400–700 ms (top-down into smaller pieces, gravity, minimal sideways) → rubble pile. Total 1.0–1.8 s.

Acceptance criteria:
- [x] The boss remains recognizable early (no piece leaves its section before the break)
- [x] It visibly collapses before crumbling
- [x] Debris moves primarily downward (small horizontal drift)
- [x] No random sprite deletion: larger structure → smaller debris, top-down
- [x] Heavy, not explosive; the end state clearly reads as dead (rubble pile)
- [x] Flows naturally into the orb / hidden-door activation

Done 2026-09-30, awaiting the owner's verdict: `DEATH` / `deathSection` / `sectionOffset` / `crumblePlan` / `pieceAt` / `deathLit` in roomKit.ts. Blocks (8 px) belong to sections (head, chest halves, upper/lower arms, hips, legs, feet) that move rigidly: stagger 150 ms (2-px hit-stop shake, the light gutters out) → collapse 450 ms (accelerating sink: head 24 px into the shoulders, knees buckle; feet never move) → break 350 ms (chest cracks 2 px apart, forearms slide off 4 px, shoulder blocks drop 16 px) → crumble top-down (release sweeps down the body over 320 ms + jitter), straight falls under gravity with ≤ 14 px drift into heap slots round the feet; blocks without a slot burst into dust on the heap. Done at ≈ 1.57 s; the door's `deathMs` = 1.6 s, then the pause → orb → jolt → slab (4.7 s in all). New frame `boss_warden_01_dead` (red eye + core dark). Capture `/art/boss-death-sequence.png` (0 / 0.09 / 0.4 / 0.6 / 0.8 / 1.0 / 1.15 / 1.3 / 1.7 s). Tests: rigid sections before the crumble, collapse before crumble, top-down, never upward, drift cap, heap on the dais, determinism.

Update 2026-09-30 (owner: "only the final crumble phase: a few larger heavy stone chunks, not small fragmented debris"): the crumble no longer releases ~100 blocks into a slot heap. After the break the body comes down as FOUR rigid chunks (`deathChunk`, `CHUNK_FALL`): the cracked torso crashes onto the floor over the buckled legs, the arms slump outward (a stepped row lean), the head drops last and comes to rest tipped on the fallen torso (a stepped column tilt); each settles over 220 ms (ease-out, no bounce); legs + feet stay as the base. Each landing kicks up 4 dust motes + 2 chips. Done at ≈ 1.5 s. Capture `/art/boss-death-chunks.png` (0.9 / 1.02 / 1.11 / 1.2 / 1.28 / 1.36 / 1.6 s / at rest).

Update 2026-09-30 (owner: "refine only the final settling phase — let the heavy pieces roll across the floor"): `ChunkMotion` / `chunkAt` in roomKit.ts. Torso drops, hops 2 px, skids 2 px — the central pile. Arms topple a quarter turn outward about their INNER foot corner (ease-in, speeding up), land flat beside and in front of the dais, hop (4 / 2 px) and skid on at different distances (left farther). Head drops onto the torso, hops 4 px, drops off and skids 16 px to the dais front, hopping 3 px. Rests are quarter turns only (pixel-exact); in-between angles show only in motion (sprite rotation). Done at ≈ 1.77 s; the door's `deathMs` is now 1.8 s (full sequence 4.9 s). Captures `/art/boss-death-roll.png` (0.95 / 1.08 / 1.18 / 1.28 / 1.4 / 1.52 / 1.64 s / at rest), `/art/boss-death-remains.png`.

Update 2026-09-30 (owner: "refine only the settling — more physically connected to the collapse, concentrated near where it fell"): the arms first drop a few px off the shoulders before they tip; every impact rocks the chunk a few degrees in a damped swing (`rock`, `ROCK_MS` 170) that dies before it rests (still quarter-turn exact); distances differ: the torso stops at once (2 px), the left arm stays close, the right arm slides on a little farther, the head bounces off the pile and rolls farthest (14 px); the arms skid back onto the dais so the remains stay on / at its edge; chips + dust stay by the pile. ≈ 1.75 s. Captures `/art/boss-death-settle.png` (1.0 / 1.1 / 1.2 / 1.3 / 1.4 / 1.5 / 1.62 s / at rest), `/art/boss-death-remains.png`.
