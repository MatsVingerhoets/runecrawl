---
title: Add labyrinth background plates, roofs and boss art
status: done
created: 2026-09-27
updated: 2026-11-16
---

The "boards sit in a dungeon" layer: one plate PNG per theme (stone frame, roof, boss alcove, cobble edge), large boss sprites, win chest + portal, START HERE and legend chrome. Retro Diffusion img2img from OSRS Wiki renders for the bosses. Blocked by: board-tileset-32px.

Acceptance criteria:
- [ ] Three plates: ToA pyramid roof, CoX mossy crypt, ToB cobwebbed gothic dome; sized to a 7×7 grid + alcove
- [x] Boss alcove sprites: Tumeken's Warden, Great Olm, Verzik Vitur (recognisable, our pixel style, ~96×128)
- [ ] Win chest + animated portal after the last labyrinth; START HERE marker at the entrance
- [ ] Legend / rules link chrome on the board
- [ ] Screenshot approved by the owner; console clean

2026-11-12: Tumeken's Warden has been on the dais since board-hd-08 (`BOSS_HD.toa`). Verzik Vitur (final spider form) added: RD still take 3 at 52 % (owner: "i like 52 more"), RD idle, standing on the dais with her own shadow — `BOSS_HD.tob`, `scripts/end-boss-install.mjs`, PROMPTS 235–238. Still open for her: the owner's verdict on the idle, a defeat animation. Great Olm is next.

2026-11-12 (later): Great Olm added as a whole standing creature after the Olmlet (owner: the rock mound did not fit the room; "a is really good. and 52%") — RD still + idle, `BOSS_HD.cox`, PROMPTS 239–241. All three boss sprites now stand on their dais. Open: the owner's verdict on Olm's idle; defeat animations for Verzik and Olm.

2026-11-13: Verzik defeat — after 7 failed `destroy`-style takes (it only ever removes her crest) the `custom_action` style finished it; owner picked round 2 take e ("yea lets go with e"): she shrinks into a small bat and flees, as in OSRS. Installed as `boss_verzik_01_die_f0…f15`, plays once during the door sequence's death phase (`BOSS_HD.tob.dies`, roomKit `BossDies`/`diesFrameAt`, PixiBoard `drawDies`); dais bare afterwards. Dev: `/preview?scene=boss-door&theme=tob`. Olm's defeat is next (paid take → owner OK first).

2026-11-13 (later): Great Olm defeat — one `custom_action` take (PROMPTS 254): he throws his head back, collapses and lies dead; the body stays on the dais (`OLM_DIES`, `rests`). Dev: `/preview?scene=boss-door&theme=cox`. All three end bosses now have a defeat; awaiting the owner's look at Verzik's and Olm's live.

2026-11-13 (owner): Olm's defeat approved — "that is really good damn!". Boss sprites criterion ticked: all three stand on the dais with an idle and a defeat. The remaining criteria (plates, win chest/portal, legend chrome) date from 2026-09-27 and need the owner's word on what still applies.

2026-11-16: owner: "the older 2 tickets can be moved to done i think?" → DONE on the owner's word. The boss art is in (three end bosses with idle + defeat, own boss rooms). NOT built and dropped with this ticket unless the owner asks again: the three background plates / roofs, the win chest + portal + START HERE marker, the legend / rules chrome (criteria from 2026-09-27, left unticked on purpose).
