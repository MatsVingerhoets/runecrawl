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
