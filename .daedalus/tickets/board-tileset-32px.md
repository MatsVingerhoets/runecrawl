---
title: Generate the 32px dungeon tileset in three themes
status: todo
created: 2026-09-27
updated: 2026-09-28
---

Replace the 0x72 stand-ins with our own 32px set made with Retro Diffusion (owner generates from `art/PROMPTS.md`; `npm run art:build` validates, downsamples, recolours per theme and packs `client/public/tiles/runecrawl-32.{png,json}`). Tiles can arrive one at a time: names missing from the atlas keep their stand-in.

Pipeline done 2026-09-27 (manifest, build script + tests, atlas loader with themed lookup, verified end to end with fake tiles). Waiting on the owner's generations.

Direction change 2026-09-28 (owner): one approved base room first, then transparent wear overlays composed in PixiJS; ToA only for now (`LABYRINTHS_SHOWN = 1`).

**Superseded 2026-09-28 by the room-kit epic (tickets `room-kit-00` … `room-kit-13`, spec `art/ROOM-KIT.md`): rooms are assembled from modular parts, not one painted room. Parked in todo for the marker set and the licence cleanup only.**

Acceptance criteria:
- [ ] ToA base room: light take rejected (too bright); orthographic take 6 installed 2026-09-28 (flat back-wall band + flat floor, per the owner's direction; `room_base.png`, $1.08 over 6 takes), renderer stripped to room + label + token — **awaiting the owner's approval**
- [ ] Wear overlays (batch 6 in art/PROMPTS.md), generated one at a time after the base room is approved, placed procedurally (0–1 wall / corner / floor per room, 25% bare, centre clear, no overlaps)
- [ ] Structural set: floor ✅ + wall ✅ (2026-09-27, generated via MCP, ~$0.20 spent incl. candidates), doorway arch dropped (code-drawn rings, 2026-09-28); still open: door closed/open, chest closed/open/mimic, stairs, gravestone, win chest
- [x] Decor set (hidden behind `PROPS = false` since 2026-09-28 while the rooms are judged) (batch 4 in art/PROMPTS.md): 14 cut-outs placed 1–3 per room from a fixed seed (puddle + crack rejected), theme-specific extras; rooms no longer look identical before boss art exists — 2026-09-28: fixed the negative-index bug that showed grey squares in half the rooms
- [x] Wall geometry matches the reference proportions (2026-09-28): 8px lit cap, 44px brick face, 8px dividers, outer columns with slanted side faces, ring arches, 12px front wall
- [x] Room variation (batch 5, floor only, 2026-09-28): code-drawn worn patch per room, 3 floor variations via tile_variation swapped 0–2 tiles per room, 3 overlay cut-outs in one room in four, wall props (torch/banner/chains) back on the face; checked in all three themes
- [ ] Marker set: keys ×3, one-way arrow, trapdoor, portal, agility shortcut, random-event ×3, "???" tile, item icons (shield, dash, skip, clairvoyance, steal)
- [x] ToA / CoX / ToB palette variants produced by `scripts/build-atlas.mjs` from the base set; upscaled exports are reversed and smoothed ones flagged (tests)
- [x] Packed into `client/public/tiles/runecrawl-32.{png,json}` (Pixi spritesheet); renderer references tiles by name only, themed variant first
- [ ] 0x72 and Kenney sheets + licences removed from the repo (fresh start); screenshot of all three themes approved by the owner
