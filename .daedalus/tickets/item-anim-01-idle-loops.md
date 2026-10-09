---
title: Give every item a small idle animation
status: todo
created: 2026-10-01
updated: 2026-10-09
---

Owner, 2026-10-01: "each item should have some sort of idle animation — a key can move up and down, the cloak can shimmer — just something to make it whimsical." One short seamless loop per item, authored by script from its approved `item-12` icon (no new illustration, no credits), played only in the item-use modal (`item-modal-03-component`); the hotbar never animates (owner, 2026-10-01). Each loop follows its icon: icon approved → loop drawn → approved in the modal.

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

Acceptance criteria:
- [ ] Shared rules agreed first: loop length (dev ~1–2 s), frame count, motion size (1–2 art px), integer steps only, seamless frame N → 1
- [ ] Per item: loop authored in the icon kit script from the approved icon, passes `scripts/content-check.mjs`, owner approves it in the modal
- [ ] Plays crisp at the modal's integer scale; `prefers-reduced-motion` shows the still icon
- [ ] Hotbar slots always show the still icon (owner: the hotbar does not animate)

2026-10-09 owner: stills first (`item-icons-02`, all batches), then the animations in batches together with the cloak. Method changes: loops come from Retro Diffusion (`rd_advanced_animation__subtle_motion` / idle, input = the approved still padded 48 → 64), not hand-authored frames (RD sprites are never edited); cost stated per batch, a cloak test first; still modal-only, `prefers-reduced-motion` shows the still.

2026-10-09 cloak test: take 1 generated ($0.25, balance $20.02), 8 frames, seamless loop; preview https://runecrawl-dev.matsv.me/art/anim-cloak-take1.html. RD redraws the sprite slightly (slimmer cloak than the still). Awaiting the owner's verdict before batching the rest (~29 loops ≈ $7.25).
