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

2026-10-13 owner on v1: "is it correct that i only see the shadows? and only one doorway is needed, the one on the gated room, the other one should be removed." → (1) yes: the pillars are the band's own palette on the band, so at play scale only the recess reads — the pillars need to differ from the band (open, owner to direct). (2) DONE: ONE doorway per passage, on the gated room's threshold (where the gate sits); the far end keeps the plain `door_*_01` strip. `roomParts()`: an open side without a gate state → `DOOR_STRIP[side]`; with one → `doorway(side)` + `gate_<kind>_…` unless `gateKind === 'none'` (new kind: the bare doorway, used by `/preview?scene=doorways` via `PixiBoard` prop `gateKind` → `mazeLayout(…, gateKind)`). Ungated passages have NO doorway (assumption — easy to flip to "every passage gets one at its deeper end"). Captures `/art/board-hd-04-doorways-v1b-{room,native,full}.png`, `/art/board-hd-04-gates-v11b-{room,native,full}.png`.

2026-10-13 owner: "the east and south doorways are on the outside whilst the north and south ones are on the inside, put them all on the inside so its part of the closed off room" → the placement RULE was already right (the doorway belongs to the room behind the door, `to`); the preview scene was inconsistent — its north/south doors led into the centre room, its east/west doors led out of it. `gatesSceneView` edges now all point INTO the centre room (g-w→g-c closed, g-e→g-c open), so the centre is the closed-off room with all four doorways (north / south / west closed, east open) and the outer rooms show the plain strips. Captures `/art/board-hd-04-doorways-v1c-{room,native,full}.png`, `/art/board-hd-04-gates-v11c-{room,native,full}.png`.
