---
title: Item icons: one pixel-art icon per inventory item
status: doing
created: 2026-09-29
updated: 2026-10-03
---

Owner, 2026-09-29: the hotbar and the chest animation both need a sprite per item. Through `art/CONTENT-KIT.md` as `ui_item_<name>_01` (e.g. `ui_item_key_bronze_01`): one prototype first (the bronze key, derived from `content_key_01`) judged in a hotbar slot and in a room, then the set. Items today: bronze / iron / steel keys; planned: shield, dash, skip, clairvoyance, steal.

Acceptance criteria:
- [x] Icon size and slot fit agreed with the owner on the prototype (same pixel density as the kit) — Oracle Eye approved 2026-10-03 ("this looks much better")
- [ ] Keys done as a family (one shape, metal tones per key); every icon passes `scripts/content-check.mjs`
- [ ] Icons for planned items made when those items land (list kept in this ticket); cost estimated before any generation
- [ ] Atlas + `/content-kit` gallery updated; owner approves

2026-10-01 prototype: `ui_item_key_bronze_01` 16×16 (32 on screen), the room key redrawn bigger in the same worn-gold tones, by `scripts/hotbar-kit.mjs`; passes content-check. Judged in a hotbar slot on `/preview?scene=hotbar`; awaiting the owner.

2026-10-03: the owner asked for a reusable sprite-creation skill before this track — `.claude/skills/sprites/SKILL.md` (spec line → route → OSRS Wiki reference via `scripts/sprite-ref.mjs` for bosses / monsters → `scripts/sprite-snap.mjs` + `content-check` → real-UI captures → one-at-a-time approval → `art/PROMPTS.md` row). Items today: 29 registry ids (`shared/src/game/items.ts`) + the key family; icons are 24 / 20 / 16 px authored. Open with the owner: route per icon (hybrid suggested: authored for geometric, generated for organic; RD Pro icon ≈ $0.18, balance ≈ $8.77).

2026-10-03 (owner: "do one first so i can see if its what i want", hybrid route OK): prototype spec — `ui_item_oracle_eye_01` — Oracle Eye, 24×24 (→ 48 px; `_m` 20, `_s` 16 by k-centroid downscale), route generated (`rd_pro__default`, kit swatch as `input_palette`, approved key as reference), reference none, judged in a hotbar slot + the item modal. Estimated USD 0.18.

Prototype BUILT 2026-10-03 (awaiting the owner): `ui_item_oracle_eye_01` + `_m` + `_s` installed in `client/public/art/ui`, `oracle-eye` in `ICONS` (`itemIcon.ts`); `art/PROMPTS.md` batch 12 row 1 (two takes, USD 0.36). Pipeline additions: `scripts/kit-swatch.mjs`, `sprite-snap --canvas / --max-colours`, `scripts/sprite-scale.mjs`, `content-check --icon`. Captures `/art/icon-oracle-eye-hotbar.png`, `/art/icon-oracle-eye-modal.png`, `/art/icon-oracle-eye-hotbar-phone.png`. Family plan after the OK: generated — scavenger-bag, greedy-hands, thiefs-hand, blood-contract, cloak, footprints, mimic-lure, mimic-detector, bait-chest, treasure-map, cartographers-ink, tracking-rune, curse-of-burden, sealed-pouch, lucky-coin (~USD 0.18–0.36 each); authored — shield, mirror-charm, portal-anchor, smoke-bomb, recall-stone, random-teleport, swap-stone, boss-locator, dungeon-compass, ancient-compass, clairvoyance, lockpick-set, skeleton-key, key:iron, key:steel (free).

2026-10-03 owner: "it looks a bit weird in the modal" (5× shows the take's rough pixels) → redrawn as an authored grid in `scripts/icon-kit.mjs` (vesica lens, gold iris, slit pupil, sandstone sclera, brown lid), same colours; the skill now says: icons = generated sketch → authored grid. Captures refreshed; awaiting the owner's verdict on the redrawn eye.

2026-10-03 redo under the refined skill (owner: "retry the oracle eye icon with the new updated skill"): spec `ui_item_oracle_eye_01` — Oracle Eye, 24×24 (→ 48 / 120 px), route generated-concept→authored (concept = take 2 reused, 0 USD), judged in hotbar slot + modal. Design: tilted Egyptian almond silhouette (§4B), iris primary / lids secondary / glint + tail accents (§4C), top-left light with cast shadow (§4E), stone lids vs gold iris (§4F). All three sizes pass `content-check --icon`; captures refreshed; awaiting the owner's verdict.

2026-10-03 owner APPROVED the Oracle Eye prototype ("this looks much better") → family starts, batch by batch, each icon through the skill's §4 rules + self-critique; first the items in the owner's live bag (smoke-bomb, lockpick-set, sealed-pouch, skeleton-key, tracking-rune), then the rest.

Batch 1 BUILT 2026-10-03 (owner's live bag): smoke-bomb, lockpick-set (padlock + pick), sealed-pouch, skeleton-key, tracking-rune — all authored in `scripts/icon-kit.mjs` (new helpers: `blank/ellipse/rect/line/recolor/outline`), 24 / 20 / 16 px, all 15 files pass `content-check --icon`, wired in `ICONS`; `art/PROMPTS.md` batch 12 rows 2–6 with self-critiques. Captures `/art/icons-batch1-*.png`. Awaiting the owner; next batch 2: shield, mirror-charm, portal-anchor, recall-stone, random-teleport, swap-stone (protections + travel).

2026-10-03 owner REJECTED batch 1 pass 1 ("all look alike, lost their identity") and rewrote the skill (§4J–4O). Pass 2 BUILT: each icon owns a silhouette class, material lane, value and one accent (see `art/PROMPTS.md` batch 12 rows 2–6 and the row plan); all 18 files pass `content-check --icon`. Captures refreshed. Awaiting the owner's look at the row.

2026-10-03 owner on pass 2: "this looks much better, only … the key part of the key gold, not the skeleton part" → done (gold shaft + bits, bone skull). Batch 1 APPROVED. Batch 2 next: shield, mirror-charm, portal-anchor, recall-stone, random-teleport, swap-stone — row-planned against batch 1 (new silhouette classes / accents, no repeats).

Batch 2 BUILT 2026-10-03: shield, mirror-charm, portal-anchor, recall-stone, random-teleport, swap-stone — row-planned (pointed / dangling / hooked / disc / rolls / diamond; wood / glass / iron / stone / parchment / gem; gold boss / glass streak / blue ring / green spiral / red ribbon / gold arrow), all 18 files pass `content-check --icon`, in `ICONS`; `art/PROMPTS.md` rows 7–12 with four-point critiques. `sprite-scale` now keeps interior cells off the outline colour. New dev aid: `/preview?scene=hotbar&items=a,b,c` fills the preview hotbar with any registry items for row captures. Captures `/art/icons-batch2-*.png`. Awaiting the owner; batch 3 next: boss-locator, dungeon-compass, ancient-compass, clairvoyance, cartographers-ink, treasure-map, footprints (locators + scouting).

2026-10-03 owner on batch 2 + skill v4: "the items all look too brown / alike due to being tied to the first board's design … each item needs its own identity but still follow the 2D style". PASS 3 BUILT: the ITEM palette (`ITEM_ROWS` in `scripts/kit-palette.mjs`, `CONTENT-KIT.md` §3d: steel / iron / parchment / brass / ivory / ink / red / green / blue / purple / glow) + `content-check --icon` checked against it (cool hues allowed, lum ≤ 215, sat ≤ 0.80, mean 60–140); all 11 non-approved icons re-materialised in `scripts/icon-kit.mjs` (same silhouettes and focal features — steel padlock, iron bomb, green pouch, ivory skull, grey rune stone, steel shield rim, blue glass mirror, steel anchor, slate recall disc, parchment + purple sigil scroll, blue gem); the Oracle Eye unchanged (approved). New `scripts/icon-row.mjs` renders any icons as one 8× row on the slot colour for the §4R check; `kit-swatch --items`. 36 files pass; 447 tests + lint green. Captures `/art/icons-pass3-*.png`; `art/PROMPTS.md` batch 12 pass 3 table. **Awaiting the owner's verdict on the row**; then batch 3 (locators + scouting).

2026-10-03 owner on pass 3: "this looks so much better!" → pass 3 APPROVED (12 icons). Next: batch 3 (boss-locator, dungeon-compass, ancient-compass, clairvoyance, cartographers-ink, treasure-map, footprints), one row, through the skill §4 incl. 4P–4S.

Batch 3 BUILT 2026-10-03 (locators + scouting): boss-locator, dungeon-compass, ancient-compass, clairvoyance, cartographers-ink, treasure-map, footprints — authored in `scripts/icon-kit.mjs` under skill v4 (materials from the object: iron + red glow, brass + white dial, worn brass + steel, purple glass, glass + ink + white quill, parchment + ink-blue sea, slate + green glow); all 21 files pass `content-check --icon`; in `ICONS`; `art/PROMPTS.md` rows 13–19 with critiques; captures `/art/icons-batch3-*.png`; design index rebuilt. Awaiting the owner; batch 4 next: thiefs-hand, curse-of-burden, cloak, lucky-coin, greedy-hands, scavenger-bag.

2026-10-03 owner on batch 3: "this looks really good!" → batch 3 APPROVED (19 icons drawn). Batch 4 next: thiefs-hand, curse-of-burden, cloak, lucky-coin, greedy-hands, scavenger-bag.

Batch 4 BUILT 2026-10-03 (sabotage + reward): thiefs-hand, curse-of-burden, cloak, lucky-coin, greedy-hands, scavenger-bag — authored under skill v4 (dark leather + gold, iron + purple glyph, indigo cloth + silver, gold + green clover, pale skin + three gems, burlap + ivory bone); all 18 files pass; in `ICONS` (cloak dropped from the fallback test); `art/PROMPTS.md` rows 20–25; captures `/art/icons-batch4-*.png`; design index rebuilt. Awaiting the owner; batch 5 next: key:iron, key:steel (key family), blood-contract, mimic-detector, mimic-lure, bait-chest — then every registry item has an icon.

2026-10-03 owner on batch 4: "ok looks good, continue" → batch 4 APPROVED (25 icons). Batch 5 (last): key:iron, key:steel, blood-contract, mimic-detector, mimic-lure, bait-chest.

Batch 5 BUILT 2026-10-03 (last): key:iron + key:steel (the bronze key's three sizes recoloured per metal in `scripts/icon-kit.mjs`), blood-contract, mimic-detector, mimic-lure, bait-chest; all 18 files pass; in `ICONS` — **every registry item now has its own icon**; the fallback test checks unknown ids only; `art/PROMPTS.md` rows 26–31; captures `/art/icons-batch5-*.png`; design index rebuilt. Awaiting the owner; then the ticket closes (acceptance: keys family ✓, every icon passes the checker ✓, planned items ✓, design page shows them ✓).

2026-10-03 owner: "make the gem for portal anchor the colour of the portal that is used" → the anchor's ring recoloured to the portal's magenta (`art/PORTAL.md` spiral tones; new `portal` row in the item palette). Batch 5 still awaiting the owner's look.
