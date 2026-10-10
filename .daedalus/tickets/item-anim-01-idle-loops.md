---
title: Item Showcase — present the item in the modal (was: idle animations)
status: done
created: 2026-10-01
updated: 2026-10-10
---

**CURRENT STATE (2026-10-10):** the approved look (owner: "absolutely fabulous", preview 3eee009) is in the game. Every rarity runs ONE shared code-drawn animation (light disc, aura, rim sparkles, glints, 180 motes at 60 fps: 45 % born on the item outline, colour cooling as they rise, near/mid/far depth, births pulsing with the light) and is told apart only by its colour family in `SHOWCASE_TIERS`: common gray, uncommon light green, rare blue/purple (two-tone disc), legendary gold/red (two-tone disc). Per-item colours (`SHOWCASE_COLORS`) and the dev `look` override are gone. RD was dropped for the showcase (DECISIONS 2026-10-10). Real modal, one item per rarity: https://runecrawl-dev.matsv.me/art/showcase-modal-rarities.png. Owner approved it in the real modal 2026-10-10 ("they look fantastic") → done.

**Earlier plan (2026-10-10, superseded):** one base showcase animation language per rarity (common / uncommon / rare / legendary), consistent across items; each item may only customise accent colour, glow hue, sparkle placement, glint placement and one small thematic flourish. The sprite stays static; the effect presents it. Built as reusable UI/VFX layers in-engine, NOT per-item frame-by-frame animations. RD explores the directions first — **with no item image sent** (owner: "it is animating the cloak itself … I expect just VFX animations we can put the item over") → `rd_animation__vfx`, text only, 96×96, transparent, $0.07 a take; 3 directions per rarity, reviewed with the untouched cloak placed on top: https://runecrawl-dev.matsv.me/art/showcase-vfx/index.html. Once a direction per rarity is approved it is the standard rarity language. Steps:
- [ ] RD VFX exploration, 3 per rarity (12 × $0.07) → owner picks one direction per rarity
- [ ] Decide the layer: the approved RD VFX loop itself (one per rarity, tinted per item — needs the owner's OK, RD output) or an in-engine layer drawn to match it
- [ ] Per-item settings table (accent, glow hue, sparkle spots, glint spots, one flourish) + the cloak as first item
- [ ] Owner approves in the real modal

 the RD cloak loop "animated well but not really what I was going for" (it proved animation works). The enlarged modal sprite must NOT idle-animate: the item stays static (at most 1–2 px, no bobbing/rotation/deformation) and a reusable **Item Showcase** effect presents it — subtle radial glow, a few small pixel sparkles around the silhouette, an occasional glint on bright edges, a slow soft light sweep, a few drifting motes, calm 2–4 s loop, elegant and readable, never flashy. Optional rarity scaling: common minimal, uncommon faint motes, rare glow + shimmer, legendary slightly stronger + refined sparkles. Cloak: purple/gold shimmer, edge sparkles, faint aura, glint on the trim. "The game is presenting an important item", not "the item performs an idle animation".

Built 2026-10-09: `client/src/game/itemShowcase.ts` (pure: `analyseSprite` + `showcaseFrame`, tiers `SHOWCASE_TIERS`, per-item colours `SHOWCASE_COLORS`) + `ItemShowcase.tsx` (glow canvas under the untouched sprite, sparkle canvas over it, the sprite's 3-px grid, 10 fps steps, 3.6 s loop, `prefers-reduced-motion` = glow only), used by `ModalSprite` in the item modal and the single-item reward modal. Captures: https://runecrawl-dev.matsv.me/art/showcase-cloak-frames.png, https://runecrawl-dev.matsv.me/art/showcase-tiers-frames.png. Owner 2026-10-10: "this looks great!" + make it feel **premium and restrained, not flashy** → toned down (4-s loop, sparkles one at a time, small and slow, single-pixel glints, fainter sweep / motes / aura); recaptured https://runecrawl-dev.matsv.me/art/showcase-cloak-frames.png and https://runecrawl-dev.matsv.me/art/showcase-legendary-frames.png. Owner 2026-10-10 after the live page: "a bit too quiet, especially the higher rarities" → rare 3 sparkles / legendary 4, sparkle peak 0.4 s (1 s life), legendary arms reach 2 cells at the peak, stronger aura + sweep + motes; common unchanged. Then "make it more, go with your gut, no need to be restrained, let's find a good one first" → v3: gold light rays turning slowly behind rare (6, brass) and legendary (8, deep gold), breathing aura, star sparkles growing to 2 / 3 cells and allowed to overlap (rare 3, legendary 5), rising mote stream (up to 11), brighter sweep, glints with a cross, layers blended; uncommon gets 1 sparkle + sweep, common a glint. Capture https://runecrawl-dev.matsv.me/art/showcase-v3-frames.png. Then "the rays look too much alike … colour alone should not be the only option" + "the items should all bob up and down a bit like the portal" → v4: each rarity its own MOTION in the game's rarity colours — legendary a gold sunburst (8 long rays one way, short rays the other), rare blue rings pulsing outwards (no rays), uncommon green motes, common plain; every item bobs 0–2 sprite px (0–6 px, 2-s rise/fall like the board portal) over a shrinking floor shadow. Capture https://runecrawl-dev.matsv.me/art/showcase-v4-frames.png. Owner 2026-10-10 on v4: "i dont like the changes at all, go back to the previous iteration" → reverted to v3 (bob + rings + double sunburst dropped). Next: RD does the animations after all — prompts for one item in all four rarities first, owner reviews before any spend. RD concepts (owner brief, 4 × 4 on the cloak): https://runecrawl-dev.matsv.me/art/showcase-rd/index.html — RD moves the cloak in most takes, effects small; awaiting the owner. Live loops for every item, grouped by rarity: https://runecrawl-dev.matsv.me/preview?scene=showcase (`&items=a,b` to pick). Waiting for the owner's final OK on the toned-down version.

Acceptance criteria (Item Showcase):
- [x] One generic effect for every modal item preview; the sprite itself never moves
- [x] Glow, sparkles around the silhouette, glints on bright edges, slow sweep, drifting motes; calm 3.6-s loop
- [x] Rarity reads at a glance: one shared animation, a colour family per rarity (owner's idea, replaces the earlier strength scaling and per-item colours)
- [x] `prefers-reduced-motion`: the glow only, standing still; the hotbar never animates
- [x] Owner approves it in the real modal (2026-10-10: "they look fantastic")

---

History — Owner, 2026-10-01: "each item should have some sort of idle animation — a key can move up and down, the cloak can shimmer — just something to make it whimsical." One short seamless loop per item, authored by script from its approved `item-12` icon (no new illustration, no credits), played only in the item-use modal (`item-modal-03-component`); the hotbar never animates (owner, 2026-10-01). Each loop follows its icon: icon approved → loop drawn → approved in the modal.

Motion ideas (draft, owner picks / changes):
| Item | Idle | Item | Idle |
|---|---|---|---|
| Keys (all metals) | bob up and down | Lockpick Set | picks jiggle |
| Skeleton Key | bob + bony glint | Cloak of Invisibility | shimmer, edges fade in and out |
| Shield | glint sweeps across | Mirror Charm | reflection flashes |
| Portal Anchor | tiny swirl around the anchor | Lucky Coin | spins (edge-on frame) |
| Smoke Bomb | fuse sparks, wisp of smoke | Recall Stone | rune pulses |
| Random Teleport | sparkles orbit | Swap Stone | two halves trade glow |
| Tracking Rune | rune pulses outward | Footprints | prints appear one by one |
| Boss Locator | needle twitches | Dungeon Compass | needle swings and settles |
| Ancient Compass | needle wobbles, faint glow | Oracle Eye | eye blinks, looks around |
| Clairvoyance | orb mist swirls | Cartographer's Ink | ink drop drips |
| Treasure Map | map corner flutters | Mimic Detector | lens glints |
| Mimic Lure | bait sways | Bait Chest | lid peeks open (teeth!) |
| Greedy Hands | fingers wiggle | Scavenger Bag | bag puffs / sags |
| Sealed Pouch | seal shines | Thief's Hand | fingers twitch |
| Curse of Burden | dark wisp drifts | Blood Contract | drop of blood beads on the seal |

Old acceptance criteria (superseded 2026-10-09):
- [ ] Shared rules agreed first: loop length (dev ~1–2 s), frame count, motion size (1–2 art px), integer steps only, seamless frame N → 1
- [ ] Per item: loop authored in the icon kit script from the approved icon, passes `scripts/content-check.mjs`, owner approves it in the modal
- [ ] Plays crisp at the modal's integer scale; `prefers-reduced-motion` shows the still icon
- [ ] Hotbar slots always show the still icon (owner: the hotbar does not animate)

2026-10-09 owner: stills first (`item-icons-02`, all batches), then the animations in batches together with the cloak. Method changes: loops come from Retro Diffusion (`rd_advanced_animation__subtle_motion` / idle, input = the approved still padded 48 → 64), not hand-authored frames (RD sprites are never edited); cost stated per batch, a cloak test first; still modal-only, `prefers-reduced-motion` shows the still.

2026-10-09 cloak test: take 1 generated ($0.25, balance $20.02), 8 frames, seamless loop; preview https://runecrawl-dev.matsv.me/art/anim-cloak-take1.html. RD redraws the sprite slightly (slimmer cloak than the still). Awaiting the owner's verdict before batching the rest (~29 loops ≈ $7.25).
