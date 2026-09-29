---
title: Animations 1: chest opening with the item bursting out
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Owner, 2026-09-29: board moments get animations. First: opening a chest — the lid opens, the item spawns out of it with pixel-art particles and is shown big on screen (then flies to the team's inventory / fades). Build a small reusable board-animation layer (above tokens, below chrome) so later moments reuse it. Needs item icons (`item-icons-01`); the item settles into its hotbar slot (`inventory-hotbar`).

Acceptance criteria:
- [ ] Animation layer + tween helper in the Pixi board; never blocks game logic or input
- [ ] Chest opening: lid, item rises out with particles (palette-bound, nearest-neighbour), big item card, then settles; works for several items at once and for an empty chest
- [ ] Triggered by the real open-chest response; other teams see nothing of the contents
- [ ] Verified with shots mid-animation; owner approves
