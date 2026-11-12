---
title: Add labyrinth background plates, roofs and boss art
status: doing
created: 2026-09-27
updated: 2026-11-12
---

The "boards sit in a dungeon" layer: one plate PNG per theme (stone frame, roof, boss alcove, cobble edge), large boss sprites, win chest + portal, START HERE and legend chrome. Retro Diffusion img2img from OSRS Wiki renders for the bosses. Blocked by: board-tileset-32px.

Acceptance criteria:
- [ ] Three plates: ToA pyramid roof, CoX mossy crypt, ToB cobwebbed gothic dome; sized to a 7×7 grid + alcove
- [ ] Boss alcove sprites: Tumeken's Warden, Great Olm, Verzik Vitur (recognisable, our pixel style, ~96×128)
- [ ] Win chest + animated portal after the last labyrinth; START HERE marker at the entrance
- [ ] Legend / rules link chrome on the board
- [ ] Screenshot approved by the owner; console clean

2026-11-12: Tumeken's Warden has been on the dais since board-hd-08 (`BOSS_HD.toa`). Verzik Vitur (final spider form) added: RD still take 3 at 52 % (owner: "i like 52 more"), RD idle, standing on the dais with her own shadow — `BOSS_HD.tob`, `scripts/end-boss-install.mjs`, PROMPTS 235–238. Still open for her: the owner's verdict on the idle, a defeat animation. Great Olm is next.
