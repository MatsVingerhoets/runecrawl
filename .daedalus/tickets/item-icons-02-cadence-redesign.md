---
title: Item icons redesign: every item to the Cloak of Invisibility's cadence
status: todo
created: 2026-10-03
updated: 2026-10-09
---

Owner brief, 2026-10-03 (installed verbatim as sprites skill §4T): redesign the full item set so every icon follows the approved Cloak of Invisibility — compact pixel-art OBJECTS that read at once at small size yet feel like miniature illustrated objects, not flat UI symbols. Silhouette → large forms → depth → material → focal feature → colour identity → contrast → detail → pixel quality → consistency. Keys, coins, bombs, maps and tools too: "do not simplify basic items into generic glyphs because their concept is simple." Benchmark = the cloak's cadence and finish, not its palette or subject.

Plan: 32 icons as literal 24-row grids in `scripts/icon-kit.mjs` (the cloak's method), `_m` / `_s` by `sprite-scale`, `content-check --icon`, row previews with `icon-row.mjs`, in batches the owner approves one by one (memory: one batch at a time):
- batch 1 — the owner's bag + the brief's own examples: key:bronze (+ iron / steel recolours), lockpick-set, skeleton-key, smoke-bomb, sealed-pouch, tracking-rune, lucky-coin, treasure-map
- batch 2 — protections + movement: shield, mirror-charm, portal-anchor, recall-stone, random-teleport, swap-stone, oracle-eye
- batch 3 — locators + scouting: boss-locator, dungeon-compass, ancient-compass, clairvoyance, cartographers-ink, footprints
- batch 4 — sabotage + reward + mimics: thiefs-hand, curse-of-burden, greedy-hands, scavenger-bag, blood-contract, mimic-detector, mimic-lure, bait-chest

Acceptance criteria:
- [ ] every icon passes the §4T eight questions (object not symbol, identifiable unlabelled, material, interior depth, one focal feature, own colour identity, cloak-level richness, interesting at modal size)
- [ ] `content-check --icon` passes at 24 / 20 / 16 for all 96 files; ≤ 12 colours each
- [ ] desktop captures: hotbar row(s) + modal per batch; design page rebuilt
- [ ] owner approves each batch

Batch 1 BUILT 2026-10-03: key:bronze (+ iron / steel; the key moved from `hotbar-kit` to `icon-kit`, five-step metal maps), lockpick-set (now a leather tool roll with three picks), skeleton-key, smoke-bomb, sealed-pouch, tracking-rune, lucky-coin (four takes: rim + groove + recessed face), treasure-map — all 30 files pass `content-check --icon`; `art/PROMPTS.md` batch 13 table; captures `/art/icons-b1-*.png`; design index rebuilt. Awaiting the owner; batch 2 next (shield, mirror-charm, portal-anchor, recall-stone, random-teleport, swap-stone, oracle-eye).

2026-10-03 owner: "continue" → batch 1 taken as approved. Batch 2 BUILT: shield, mirror-charm, portal-anchor (two takes — limbs drawn 1 px wider than they read because the outline takes the edge), recall-stone, random-teleport (now a scroll), swap-stone (gem in a setting), oracle-eye (stone amulet) — all 21 files pass; PROMPTS batch 13 rows 9–15; captures `/art/icons-b2-*.png`. Awaiting the owner; batch 3 next (boss-locator, dungeon-compass, ancient-compass, clairvoyance, cartographers-ink, footprints).

2026-10-04: paused, back to todo — item icons now start as Retro Diffusion prompts (skill `.claude/skills/sprite-prompt`; the cloak is an RD take); the hand-drawn batches 1–2 stay installed. Resume as RD prompts per item, one batch at a time.

2026-10-09: superseded by `item-icons-03-rd-redo` (owner: redo every icon except the cloak as an RD take). Deleting this one is the owner's call.
