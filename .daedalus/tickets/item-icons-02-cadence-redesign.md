---
title: Item icons redesign: every item to the Cloak of Invisibility's cadence
status: done
created: 2026-10-03
updated: 2026-10-09
---

Owner brief, 2026-10-03 (installed verbatim as sprites skill §4T): redesign the full item set so every icon follows the approved Cloak of Invisibility — compact pixel-art OBJECTS that read at once at small size yet feel like miniature illustrated objects, not flat UI symbols. Silhouette → large forms → depth → material → focal feature → colour identity → contrast → detail → pixel quality → consistency. Keys, coins, bombs, maps and tools too: "do not simplify basic items into generic glyphs because their concept is simple." Benchmark = the cloak's cadence and finish, not its palette or subject.

Plan (2026-10-09, owner: "change all other items beside the cloak"): every icon except the cloak becomes a Retro Diffusion take with the cloak's settings (sprite-prompt skill §17, `rd_pro__default`, 48×48), prompts written with the sprite-prompt skill first, installed untouched (background → transparent only, `scripts/rd-icons.mjs`, skill §18), shown at 72 px in the hotbar. The object should fill its canvas like the cloak does. ~$0.18 per take (~$5.40 for 30 icons): cost stated and approved before each batch. Batches, the owner approves each before the next (owner 2026-10-09: fewer items per batch, 2–3 each):
- batch 1 (DONE): key:bronze, key:iron, key:steel, lockpick-set, smoke-bomb, sealed-pouch, tracking-rune
- batch 2 protections: shield, mirror-charm, portal-anchor
- batch 3 movement: recall-stone, random-teleport, swap-stone
- batch 4 locators: boss-locator, dungeon-compass, ancient-compass
- batch 5 scouting: clairvoyance, oracle-eye, footprints
- batch 6 maps: cartographers-ink, treasure-map
- batch 7 sabotage: thiefs-hand, curse-of-burden, blood-contract
- batch 8 rewards: lucky-coin, greedy-hands, scavenger-bag
- batch 9 mimics: mimic-detector, mimic-lure, bait-chest

Acceptance criteria:
- [x] prompts per batch in `art/PROMPTS.md`, cost estimated and approved before generating
- [x] each picked take installed untouched via `scripts/rd-icons.mjs`
- [x] per batch: capture of the real 72-px hotbar (`?items=` on the play screen) + the item modal
- [x] the owner approves every batch; all 30 icons replaced
- [x] `npm run art:build`, lint and tests pass; design page rebuilt

History (the earlier hand-drawn plan: 24-row grids in `scripts/icon-kit.mjs`):

Batch 1 BUILT 2026-10-03: key:bronze (+ iron / steel; the key moved from `hotbar-kit` to `icon-kit`, five-step metal maps), lockpick-set (now a leather tool roll with three picks), skeleton-key, smoke-bomb, sealed-pouch, tracking-rune, lucky-coin (four takes: rim + groove + recessed face), treasure-map — all 30 files pass `content-check --icon`; `art/PROMPTS.md` batch 13 table; captures `/art/icons-b1-*.png`; design index rebuilt. Awaiting the owner; batch 2 next (shield, mirror-charm, portal-anchor, recall-stone, random-teleport, swap-stone, oracle-eye).

2026-10-03 owner: "continue" → batch 1 taken as approved. Batch 2 BUILT: shield, mirror-charm, portal-anchor (two takes — limbs drawn 1 px wider than they read because the outline takes the edge), recall-stone, random-teleport (now a scroll), swap-stone (gem in a setting), oracle-eye (stone amulet) — all 21 files pass; PROMPTS batch 13 rows 9–15; captures `/art/icons-b2-*.png`. Awaiting the owner; batch 3 next (boss-locator, dungeon-compass, ancient-compass, clairvoyance, cartographers-ink, footprints).

2026-10-04: paused, back to todo — item icons now start as Retro Diffusion prompts (skill `.claude/skills/sprite-prompt`; the cloak is an RD take); the hand-drawn batches 1–2 stay installed. Resume as RD prompts per item, one batch at a time.

2026-10-09: replanned as RD takes (above); a duplicate ticket `item-icons-03-rd-redo` was created by mistake and merged back here.

2026-10-09: Skeleton Key dropped from batch 1 (owner: leaves the game, `item-14-remove-skeleton-key`); the new bone key gets its icon under `item-13-bone-key`. Owner said hold before generating batch 1.

2026-10-09 batch 1: owner approved; INSTALLED untouched via `scripts/rd-icons.mjs` — bronze key, lockpick set, sealed pouch, tracking rune (takes 1), smoke bomb (take 5, a vented canister after 4 misses). Bone key take 3 kept as a candidate for `item-13`. `icon-kit.mjs` now skips RD-owned icons. Next: iron + steel keys from the bronze (reference + seed 6306, $0.36); balance $1.75 — top-up needed before batch 2.

2026-10-09: iron + steel keys from the bronze (reference + seed) — owner: "those keys look fabulous". **Batch 1 DONE** (bronze, iron, steel, lockpick set, smoke bomb, sealed pouch, tracking rune; bone key candidate for item-13). Next: batch 2 (shield, mirror-charm, portal-anchor, recall-stone, random-teleport, swap-stone, oracle-eye, lucky-coin) — prompts first; RD balance $1.39, needs a top-up for 8 takes (~$1.44).

2026-10-09 batch 2: shield, mirror charm, portal anchor (medieval tether stake) takes 1 INSTALLED. The shield's "missing pixels" and the mirror's dark streaks were background-removal bugs (enclosed white highlights cleared as holes), not RD: hole clearing is opt-in now (`HOLES`, keys only), and the fill seeds from every edge pixel (the anchor's base). Waiting for the owner's look at the shield + mirror. RD balance $0.85.
2026-10-09: owner: "oh man they look good!" → **batch 2 DONE**. Batch 3 prompts written (art/PROMPTS.md).
2026-10-09 batch 3: recall stone t1, random teleport t1, swap stone t3 (owner's split-stone brief, ruby + emerald) INSTALLED; owner liked the swap stone — waiting for the look at the set. A parallel session also generated batch 3 takes 1 (commit 2d2dfb0).
2026-10-09: owner: "man they look so cool" → **batch 3 DONE**. Batch 4 (locators) prompts written.
2026-10-09: owner: "yes they all look great!" → **batch 4 DONE** (dungeon compass t1, boss locator t2, ancient compass t1 installed).
2026-10-09: **batch 5 DONE** — clairvoyance t1, oracle eye t1, footprints t3 (owner: Marauder's-Map style, "good enough") installed. Batch 6 prompts written.
2026-10-09: **batch 6 DONE** — cartographer's ink t2 (t1 had a baked-in white card), treasure map t1 installed. Batch 7 prompts written.
2026-10-09: **batch 7 DONE** — thief's hand t1, curse of burden t2, blood contract t1 installed. Batch 8 prompts written.
2026-10-09: **batch 8 DONE** — lucky coin t1, greedy hands t2 (t1 baked-in card), scavenger bag t1 installed. Batch 9 (last) prompts written.
2026-10-09: owner: "yes they look good" → **batch 9 DONE** (mimic detector, mimic lure, bait chest, takes 1). **Ticket DONE**: every registry icon except the Skeleton Key (leaving the game, `item-14`) is an owner-approved RD take installed via `scripts/rd-icons.mjs`; overview `/art/icons-rd-all.png`; art:build, lint and 451 tests pass. Bone key take 3 waits for `item-13`. Next: animations (`item-anim-01`) with the cloak.
