---
title: Give the ToB and CoX boards their own room ambience
status: todo
created: 2026-11-15
updated: 2026-11-15
---

Owner 2026-11-15: the two other boards should get detailed work "like the scarab and lights and stuff but in their own theme". Today all three boards draw the Egyptian set from `board-hd-05-wear` (wall sconces with a flame loop and warm glow, the sand trickle, the scarab in cleared rooms), only tinted with `KIT_TINT[lab.theme]` (PixiBoard `addTrickle` / `addScarab`). Sand and scarabs belong to the tomb, not to a vampire theatre or the chambers.

Each piece is proposed first, then made one at a time and approved in a real room of that board (memories `board-visuals-agree-before-building`, `motion-show-live`). Tiny critters are hand-drawn text maps (`tiny-critters-hand-drawn`); bigger props are RD with the room's palette, priced and asked per take. Ideas to agree with the owner, not decided: ToB — candle sconces with a purple flame, a blood drip from the top wall, a small bat or spider; CoX — glowing crystals in the wall, a water drip, a small cave critter. Room-type light pools are a separate ticket: `room-ambient-light`.

Acceptance criteria:
- [x] Owner agrees a short list per board (2026-11-15: "yes those look good as starter ideas" — ToB purple candle sconces / blood drip / small bat or spider; CoX wall crystals / water drip / cave critter)
- [ ] ToB: each piece approved live in a ToB room at 1280 and 1920 × 950
- [ ] CoX: each piece approved live in a CoX room at 1280 and 1920 × 950
- [ ] The ToA board keeps its sconces, sand and scarab unchanged; the other two no longer show sand or scarabs
- [ ] The ToB and CoX walls lose the Egyptian look (owner 2026-11-15: "gj catching the walls being egyptian … this needs to be fixed"): the ankh / eye / lotus glyph panels of the top wall and the Egyptian torch sconce are replaced by pieces of each board's own theme, approved live; ToA unchanged
- [ ] Pieces chosen per `lab.theme` in one place; reduced motion holds rest frames; tests + tsc green

2026-11-15: falling effect built for both (free, code): `TRICKLE_LOOK` in `client/src/game/sandTrickle.ts` — ToA sand unchanged, ToB `BLOOD_DRIP`, CoX `WATER_DRIP` (single 2-px drops, far apart, small stain; own colours, not theme-tinted). Dev switch `&drip=1` starts pours at once. Tests added; tsc + full suite green. Shown: `client/public/art/board-drips-v1.png`, live `/preview?scene=content&theme=tob&drip=1` (corridors beside the rooms). Not yet approved. Found while checking: the ToB / CoX walls still carry the Egyptian glyph panels (ankh, eye, lotus) and the Egyptian sconce, only tinted — told the owner. Next: owner's verdict on the drips; then critters (hand-drawn) and wall lights (RD, priced, asked).
2026-11-15: owner on the drips: "can you make it look a bit more like a liquid? it needs to move different than the sand since its another material" → liquid model (`hang` / `gravity` in `TrickleLook`): a bead hangs at the seam and swells (1 → 2 px), lets go and accelerates, stretching to 3–4 px, two droplets splash up at the foot, a flat one-row puddle stays. Blood hangs longer and falls slower than water. Tests updated, suite green. Shown: `client/public/art/board-drip-liquid-v1.png` (six moments of one drop), live `/preview?scene=content&theme=tob&drip=1`. Awaiting the owner.
2026-11-15: owner on the liquid drips: "that looks better" → falling effect accepted for both boards. Egyptian walls added as a criterion (kit pieces = text maps `art/maps/*.pix`, judged at 8×; RD only for pieces housed in the wall stone, asked first).
2026-11-15: critters built (free, hand-drawn text maps `art/gen/candidates/{spider,newt}-tiny-*.pix`, `CRITTER=… scripts/scarab-frames.mjs`): ToB a black spider with a red mark, CoX a pale newt (a baby Olm); `CRITTER_FRAMES` in `scarab.ts`, same runs as the scarab, own colours. `&drip=1` also starts the first run at once. Suite green. Shown: `client/public/art/board-critters-v1.png`, live `/preview?scene=content&theme=tob&drip=1`. Awaiting the owner. Left: wall lights (RD, ask first) and the Egyptian wall panels.
2026-11-15: owner: "both creatures look good" → critters accepted. Left: wall lights + Egyptian wall panels.
2026-11-15: Egyptian walls — found: the motifs are the three carved panels of `wall_top_01` (lotus cols 2–21, ankh 56–71, eye 98–118, teal inlay) + the torch sconce (`ambience_sconce_f*`); the stone itself is neutral. Tool: `scripts/wall-top-theme.mjs <tob|cox> <out> [preview]` re-carves the panels from `art/maps/wall_top_carvings_<theme>.json` (stone untouched). SAMPLE shown: ToB bat in the lotus panel, `client/public/art/wall-carving-tob-bat-v1.png` (old over new, tinted). Proposed to the owner: ToB bat / blood chalice / spider web, red inlay; CoX crystal cluster / coiled snake / Olm head, green inlay; lights free first (ToB purple flame on the existing bracket, CoX a hand-drawn glowing crystal), RD only if those fail (~$0.32 per light). Not wired: needs a per-theme `wall_top` name in `roomParts` (+ `wall_top_door_01`, which copies cols 0–23 and 120–127). Awaiting the owner.

