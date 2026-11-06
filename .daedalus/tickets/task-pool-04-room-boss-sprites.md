---
title: Show each Monster Room's boss
status: doing
created: 2026-11-02
updated: 2026-11-05
---

Split from task-pool-02: the rooms now hold the pool's boss tasks (Zulrah, GWD generals, multi-boss rooms …), but the board's enemy sprites still only know the old placeholder monsters (`client/src/game/enemies.ts` reads the title). A sprite per boss (~60, plus how a multi-boss room shows two or three) is art work: spec and owner OK first, one sprite at a time.

Acceptance criteria:
- [ ] owner-approved look for a boss in a room (DONE 2026-11-03: Vorkath, recipe in DECISIONS), and for a multi-boss room (open)
- [x] the room's enemy comes from the task's `pool` id (its boss / family), not the title (`enemySpriteFor`, client/src/game/enemies.ts)
- [ ] sprites for the bosses, added one at a time with the owner — done: Vorkath (still + 6-fps idle), Zulrah (still + 6-fps idle, tall over the wall, swamp puddle with a scripted ripple, 2026-11-03), General Graardor (70 %, 6-fps idle with frame 1's eyes, boots shadow, 2026-11-04), Kree'arra (80 %, hovering shadow), Kalphite Queen form 1 (70 %, fixed idle), K'ril Tsutsaroth (80 %, idle take 2 + face fix), Commander Zilyana (70 %, rebuilt left wing, idle take 2 with frame 1's still legs) — batch 1, 2026-11-04; room bosses on their own sprite sheet `bosses.png`; shadows approved (Zulrah: puddle only); batch 2: Vardorvis (70 %, raw idle), Cerberus (70 %, idle played forward and back, 14 frames) — 2026-11-04; Alchemical Hydra (65 %, raw idle; pet icon fix) ; King Black Dragon (54 %, head/tail fixed, fin removed, RD idle take 3 raw, `wide` 101 px) — 2026-11-05: batch 2 done; batch 3 (2026-11-05): Phantom Muspah (70 %, glow colour fix), Duke Sucellus (80 %, back/ice gap fix), The Leviathan (70 %, take 2, no shadow), The Whisperer (70 %, 8 fps); Vorkath enlarged to 125 %; batch 4 (2026-11-05): Dharok for Barrows (70 %, axe + eyes fixed), Araxxor (55 %, `wide`, idle built from the still with RD's motion — RD idles flickered), Kraken (60 %, blue pool + ripple, no shadow), Thermonuclear smoke devil (70 %, RD's own shadow held steady); batch 5 (2026-11-05): Abyssal Sire (70 %, from the owner's picture, RD's own shadow), Grotesque Guardians → Dusk combined form (70 %, owner's picture, feet planted), Dagannoth Kings → Rex (70 %), Callisto (60 %, idle take 2); batch 6 (2026-11-06): Vet'ion for skeletons (70 %, idle take 2 raw), Venenatis for spiders (47 %, idle built from the still), Scorpia (60 %, raw idle), Crazy archaeologist (60 %, trouser speck fix); batch 7 (2026-11-06): Royal Titans, both in one sprite (64 %, raw idle)
