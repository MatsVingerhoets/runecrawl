---
title: Redo every item icon except the cloak as a Retro Diffusion take
status: todo
created: 2026-10-09
updated: 2026-10-09
---

Owner 2026-10-09, after hotbar icons went to 72 px: "we need to change all other items beside the cloak". The cloak (RD take 3, installed as is) is the benchmark. The other 31 icons are still hand-drawn grids, and several draw small inside their 48-px canvas. Each icon is written as a prompt with the sprite-prompt skill and generated with the cloak's settings (skill §17: `rd_pro__default`, 48×48). RD output is installed as is: background → transparent only (`scripts/rd-icons.mjs`, skill §18). Supersedes the hand-drawn plan in `item-icons-02-cadence-redesign`.

Batches, one at a time, the owner approves each before the next:
- batch 1: key:bronze, key:iron, key:steel, lockpick-set, skeleton-key, smoke-bomb, sealed-pouch, tracking-rune
- batch 2: shield, mirror-charm, portal-anchor, recall-stone, random-teleport, swap-stone, oracle-eye, lucky-coin
- batch 3: boss-locator, dungeon-compass, ancient-compass, clairvoyance, cartographers-ink, treasure-map, footprints
- batch 4: thiefs-hand, curse-of-burden, greedy-hands, scavenger-bag, blood-contract, mimic-detector, mimic-lure, bait-chest

Cost: about $0.18 per take, so ~$5.60 for one take of each of the 31 icons. State the estimate and get the owner's OK before each batch.

Acceptance criteria:
- [ ] prompts for each batch in `art/PROMPTS.md` (sprite-prompt skill format), cost estimated and approved before generating
- [ ] each picked take installed untouched via `scripts/rd-icons.mjs`; the object fills its canvas like the cloak does
- [ ] per batch: capture of the real 72-px hotbar (`?items=` on the play screen) + the item modal
- [ ] the owner approves every batch; all 31 icons replaced
- [ ] `npm run art:build`, lint and tests pass; design page rebuilt
