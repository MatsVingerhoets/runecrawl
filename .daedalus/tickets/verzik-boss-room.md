---
title: Give Verzik's boss room its own look
status: doing
created: 2026-11-13
updated: 2026-11-13
---

The ToB boss room is still the Egyptian room under a red tint. Same job as `olm-boss-room` (done), same recipe (memory `boss-room-own-look-recipe`): RD concept of the whole room as one drawn interior, bottom by outpainting, mirrored, `BOSS_ROOM_STYLE.tob`.

Acceptance criteria:
- [ ] Owner approves a whole-room concept (theme: gothic throne room overrun by her webs — my pick, to be confirmed)
- [ ] Interior built into the board (`boss_tob_*`, `BOSS_ROOM_STYLE.tob.interior`), kit side and bottom walls framing it
- [ ] An exit that fits the room, sealed until she is beaten, with its own opening animation drawn in place
- [ ] Lights / small motion (candle flames) and something that reacts when she dies
- [ ] Verzik stands right on the dais (contact point, shadow); her bat defeat still reads
- [ ] Owner approves the live room; tsc + tests green

Notes:
2026-11-13: concept 1 sent on my own pick of theme (PROMPTS 268, $0.18): `art/gen/candidates/verzik-room/verzik-concept1-0.png`; mirrored with Verzik → `client/public/art/verzik-room-concept-v1.png`. Waiting for the owner's verdict before building.
2026-11-13: owner on concept 1: "i think its a bit over the top" → concept 2, calm and sparse (PROMPTS 269): arch niches, small dais, red carpet, four columns, webs only in the corners and on the broken columns → `client/public/art/verzik-room-concept-v2.png`. Waiting for the verdict (v1 too much, v2 possibly too plain — a middle is one more take).
2026-11-13: owner on concept 2: "thats better but … some purple tints maybe nice since thats the bosses signature color. not too much tho. also the candles on the dais are under verzik which looks weird" → concept 3 (PROMPTS 270; reference = concept 2 so the layout stays): empty dais, candelabra on the floor at the dais's front corners with purple light, purple-lit niches beside the doorway → `client/public/art/verzik-room-concept-v3.png`. Known weak spot: the carpet is a flat dark slab now. Waiting for the verdict.
2026-11-13: owner on concept 3: "can you make verzik a bit smaller?" → size mock in the concept room, 52 % (now, 104 × 96) / 46 % (92 × 85) / 40 % (79 × 74), from the existing k_centroid shrinks `room-boss/verzik-t3-s{52,46,40}.png` → `client/public/art/verzik-room-sizes-v1.png`. A new size needs her idle (RD idle, $0.14) and the bat defeat (custom_action, $0.25) remade from the smaller still; `stands` shadow scales with it. Waiting for the pick.
2026-11-13: owner: "46% is better" (SIZE DECIDED: 46 %, still = `room-boss/verzik-t3-s46.png`; idle + bat defeat to be remade from it) and asked for all three boss rooms side by side → bottom of concept 3 outpainted (PROMPTS 271) and `client/public/art/boss-rooms-all-v1.png` (ToA live, CoX live, ToB concept + Verzik 46 %). My finding next to the others: the ToB concept is much darker and flatter, its bricks far smaller than the kit floor's, the carpet a blank slab — it needs a brighter retake with the kit's brick scale before building. Waiting for the owner.
2026-11-13: owner "yes retry" → concept 4 (PROMPTS 272: real room + concept 3 as references → brighter, patterned carpet, doorway) + its bottom (273) → `art/gen/candidates/verzik-room/verzik-bottom2.png` (184 × 368). Comparison `client/public/art/boss-rooms-all-v2.png` (`scripts/boss-rooms-compare.mjs`). Remaining gap vs the other rooms: small bricks instead of big slabs, still the darkest of the three. Waiting for the verdict.
2026-11-13: owner on concept 4: "i dont really like that it is deviating so much from the other rooms. like the floor tiles are completely different. its like a different style" → the SHARED kit floor stays; only the concept's furniture is used. RD blanked the floor to flat green in place (PROMPTS 274) → `scripts/verzik-room-mock.mjs` composites back wall, dais, carpet, columns, candelabra, webs over the kit floor + kit walls → `verzik-room-mock-v1.png`, comparison `client/public/art/boss-rooms-all-v3.png`. Build plan if approved: NOT one interior image — a transparent furniture overlay (`boss_tob_furniture`, 368 × 368, seen colours, untinted) over the kit floor (extend `BossRoomStyle` with `overlay`), candle glow as pulses, door seal drawn in the doorway. Note for Olm's cave: its floor is RD's (owner approved it as is).
2026-11-13: owner on the shared-floor mock: "thats better, olms room is fine since it looks like the other floor, the pillars look strange on the new floor/room tho" → mock v2 (`PILLARS=kit`): the concept's slim columns left out, the kit's `boss_pillar_03` on its four spots under the tint → `verzik-room-mock-v2.png`, comparison `client/public/art/boss-rooms-all-v4.png`. Olm's drawn floor is confirmed fine. Waiting for the verdict.
2026-11-13: owner on the kit pillars: "copying the same ones wont work since theyre made for the first room. they still need to fit the new esteathic" → a gothic column drawn in place on the shared floor (PROMPTS 275), cut out and set on the four pillar spots (`PILLARS=gothic`) → `verzik-room-mock-v3.png`, comparison `client/public/art/boss-rooms-all-v5.png`. Rule: shared = floor + walls only; every piece of furniture is the room's own, drawn on the shared floor. Waiting for the verdict.
