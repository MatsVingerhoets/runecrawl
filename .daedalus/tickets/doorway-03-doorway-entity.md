---
title: Build the doorway entity: four tunnel sprites and the mouth rect
status: doing
created: 2026-10-13
updated: 2026-10-13
---

Blocked by: doorway-02-kit-fit-candidates. The doorway is a kit part of its own: `doorway_{top,bottom,left,right}_01` (tunnel + faces + dark depth, no gate) replace the `door_*` floor strips; `roomKit.ts` exports `DOORWAY_MOUTH[side]` — the rect a gate sprite fills — and `roomParts()` emits the doorway on its own layer.

Acceptance criteria:
- [ ] four doorway sprites authored by one script (`scripts/doorway-hd.mjs`), one design rotated/mirrored, in the room kit's stone and palette
- [ ] `DOORWAY_MOUTH` per side exported and covered by `roomKit.test.ts` (inside the doorway, never over masonry)
- [ ] `/preview?scene=doorways` shows one room with all four doorways and a corridor beyond each, no gates
- [ ] lint + tests green, `art/ROOM-KIT.md` Doorways section written

2026-10-13: a first cut is INSTALLED ahead of doorway-01/02 (built straight from the owner's "make the doorway an entity" brief): `scripts/doorway-kit.mjs` (not `doorway-hd.mjs`) → `doorway_{top,bottom,left,right}_01` = jamb pillars over the band + the passage floor sunk into a recess + reveals (candidate A of doorway-02: the current walls kept); `roomKit.doorway(side).slot` is the mouth rect (named `slot`, not `DOORWAY_MOUTH`), covered by `roomKit.test.ts`; `/preview?scene=doorways` shows the bare doorways; ROOM-KIT Doorways section written. Captures `/art/board-hd-04-doorways-v1-*.png`. Open: the owner's verdict on the doorway itself; whether it becomes a TUNNEL with converging faces (the reference) or stays pillars + recess — doorway-01/02 decide that.
