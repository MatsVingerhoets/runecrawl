---
title: Open chests, doors and waiting rewards from the board and HUD
status: done
created: 2026-10-03
updated: 2026-10-03
---

HUD track part 2 (owner 2026-10-03). The panel's buttons go into the game: tapping the chest in the current room opens it, tapping the great door / portal brings back its prompt, a HUD reward icon glows while an offer waits and reopens the RewardModal, armed items (Scavenger Bag, Greedy Hands) show as a small marker by the hotbar. Each board visual approved in a real room first. Blocked by: `hud-01-task-counter`.

Acceptance criteria:
- [x] Tapping the own room opens its chest; the hero announces the find ("A Smoke Bomb! Into the bag.") or says the chest is empty
- [x] Tapping the own room brings the portal / great-door prompt back after "Not now" / "Not yet" (the open gate itself was already tappable)
- [x] A glowing HUD icon shows while `pendingRewards` is non-empty (count badge for several) and opens the modal; gone when answered
- [x] Armed items show as a marker with a tooltip, not a text line
- [x] Verified with daedalus-browse screenshots (desktop + 390 px phone); owner approves each part (owner 2026-10-03, moving on in the agreed order; the chest line gives way to `anim-01-chest-open` later)

**Built 2026-10-03 (awaiting the owner's OK):** `hereAction` in `client/src/game/hud.ts` + `onHere` prop on `PixiBoard` (the own room gets a pointer cursor only when a tap does something); `HudSide` in `Hud.tsx` (armed markers = dim icon with a green edge; reward bag = gold edge, pulsing glow, count badge) right of the hotbar, on phones next to the plaque above the hotbar; the hero's bubble now announces chest loot and stays on screen near the board's edge (the tail slides towards the hero). Captures: `/art/hud-reward-glow.png` + `-phone`, `/art/hud-armed-marker.png`, `/art/hud-chest-tap.png`, `/art/hud-portal-tap.png`. Live checks ran with the owner's team (chest opening and test drop undone, chest_openings row removed, baseline restored). Dev: `window.__rc.scene` exposes anchors/cells for headless taps.
