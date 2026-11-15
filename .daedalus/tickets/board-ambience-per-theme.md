---
title: Give the ToB and CoX boards their own room ambience
status: todo
created: 2026-11-15
updated: 2026-11-15
---

Owner 2026-11-15: the two other boards should get detailed work "like the scarab and lights and stuff but in their own theme". Today all three boards draw the Egyptian set from `board-hd-05-wear` (wall sconces with a flame loop and warm glow, the sand trickle, the scarab in cleared rooms), only tinted with `KIT_TINT[lab.theme]` (PixiBoard `addTrickle` / `addScarab`). Sand and scarabs belong to the tomb, not to a vampire theatre or the chambers.

Each piece is proposed first, then made one at a time and approved in a real room of that board (memories `board-visuals-agree-before-building`, `motion-show-live`). Tiny critters are hand-drawn text maps (`tiny-critters-hand-drawn`); bigger props are RD with the room's palette, priced and asked per take. Ideas to agree with the owner, not decided: ToB — candle sconces with a purple flame, a blood drip from the top wall, a small bat or spider; CoX — glowing crystals in the wall, a water drip, a small cave critter. Room-type light pools are a separate ticket: `room-ambient-light`.

Acceptance criteria:
- [ ] Owner agrees a short list per board (wall light, falling effect, critter) before anything is made
- [ ] ToB: each piece approved live in a ToB room at 1280 and 1920 × 950
- [ ] CoX: each piece approved live in a CoX room at 1280 and 1920 × 950
- [ ] The ToA board keeps its sconces, sand and scarab unchanged; the other two no longer show sand or scarabs
- [ ] Pieces chosen per `lab.theme` in one place; reduced motion holds rest frames; tests + tsc green
