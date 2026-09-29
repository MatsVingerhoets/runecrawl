---
title: Fog of war 3: one continuous fog mass across hidden cells
status: done
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-02-cloud-layers. Mask the cloud layers with an irregular, pixel-stepped shape built from the hidden cells + the gaps between them (+ the far half of gaps toward visible / adjacent / discovered cells) so adjacent hidden cells merge, corridors vanish into the clouds and hidden room shapes are not readable from the fog edge; the front cloud layer overlaps the mask edge with soft irregular cloud shapes.

Owner brief v3 (2026-09-29): one continuous mist / cloud mass over all connected hidden rooms — dense body that hides everything, soft irregular cloud edges, animation mainly on the edges (drift, curl), slow body; never one square per room, never tile boundaries, never semi-transparent black rectangles, never sparse smoke particles as the main effect; adjacent rooms only the veil; the mass retreats and reshapes as rooms are revealed.

Built (2026-09-29): `fogField()` (fog.ts, pure) — hidden cells + the gaps between them in one mask, blurred by `FOG.cloudSoftness` (64 px) so cells merge and corners round off, non-hidden rooms cut back out; `fogMist.ts` — the field thresholded against domain-warped noise on the CPU into a 1/4-size canvas shown nearest (4 px mist pixels): dome ("cauliflower") noise for the edge and for two stacked puff layers (front puffs with lit tops + shadowed undersides, back puffs darker), outward bulges limited so the mist never reaches a room; 8 fps redraw (12 fps after the owner tweak), ~14 ms per redraw (~18 ms after it) on the dev browser for a 7 × 7, noise tables ~260 ms once per page load. The veil now covers only the adjacent room + the near half of its corridors (the old cell+gap cover was the dark blocks). Plate title + counter moved above the fog. Scene B (`/preview?scene=fog-b`) walks the path so the transitions can be watched.

Acceptance criteria:
- [x] Mask from `fogCells()`; stepped edges (4 px mist pixels, dithered fringe, no smooth blur), no square per-room blocks visible — `/art/fog-mass-a.png`, `-c.png`
- [x] Scenes C and D: continuous mass across the region; corridor into a hidden room disappears naturally — `/art/fog-mass-c.png`, `-d.png`; tests: field flat across hidden cells + gaps, zero on non-hidden rooms, corners rounded, far half of a corridor into a hidden room swallowed
- [x] Edges move while standing still (2.6 % of the pixels change in 2 s — `/art/fog-drift-t0.png` / `-t2.png`)
- [x] Owner approves the fog look and edge at 1× and 2× (2026-09-29: "i like this, i like this alot!") (`/art/fog-mass-x2.png`, live `/preview?scene=fog-a|c|d`)
