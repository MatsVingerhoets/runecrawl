---
title: Generate the 32px dungeon tileset in three themes
status: todo
created: 2026-09-27
updated: 2026-09-27
---

Replace the 0x72 stand-ins with our own 32px set made with Retro Diffusion (owner generates from prompts; Claude post-processes, packs the sheet and writes the tile list). One theme is generated, the other two are palette-swapped by script. Blocked by: board-32px-foundation.

Acceptance criteria:
- [ ] Structural set: 6+ floor variants, wall face/cap/corners/T-joints, doorway arch, locked door (closed/open), chest (closed/open/mimic), start stairs, boss gate
- [ ] Marker set: keys ×3, one-way arrow, trapdoor, portal, agility shortcut, random-event ×3, "???" tile, item icons (shield, dash, skip, clairvoyance, steal)
- [ ] ToA / CoX / ToB palette variants produced by `scripts/` from the base set; all tiles pass a nearest-neighbour scale check
- [ ] Packed into `client/public/tiles/runecrawl-32.png` + tile list; renderer references tiles by name only
- [ ] 0x72 and Kenney sheets + licences removed from the repo (fresh start); screenshot of all three themes approved by the owner
