---
title: Animations 1: chest opening with the item bursting out
status: todo
created: 2026-09-29
updated: 2026-10-20
---

Owner, 2026-09-29: board moments get animations. First: opening a chest. Sequence (owner): the lid opens → the item comes up out of the chest (with pixel-art particles) → it moves to the centre of the screen and grows big, under the title **"You have found <item>!"** → the player clicks a button to proceed → the card closes and the item is simply in the inventory hotbar (no fly-to-slot animation). Build a small reusable board-animation layer (above tokens, below chrome) so later moments reuse it. Needs item icons (`item-icons-01`); the item lands in the hotbar (`inventory-hotbar`).

Acceptance criteria:
- [ ] Animation layer + tween helper in the Pixi board; the game state updates at once (the animation never delays or blocks logic)
- [ ] Chest opening: lid opens, item rises out with particles (palette-bound, nearest-neighbour), then moves to the screen centre and scales up
- [ ] Centre card: big item icon, title "You have found <item>!" (Tiny5, parchment palette), a button to proceed; several items → all on one card (owner; for now a chest holds one item); empty chest → "The chest is empty"
- [ ] Proceed closes the card; the item simply appears in the hotbar, no second animation
- [ ] Triggered by the real open-chest response; other teams never see the contents
- [ ] Verified with shots mid-animation and of the card (desktop: 1280 and 1920); owner approves

**Note 2026-10-03:** the trigger exists — tapping the own room opens the chest (`hud-02`, `onHere` in `PixiBoard`, `onOpenChest` in `App.tsx`); the hero's bubble line ("A Smoke Bomb! Into the bag." / empty-chest line) is the stop-gap this ticket replaces with the lid + rise + centre card. Owner-agreed order: HUD track (`hud-03`, `hud-04`) → `item-icons-01` → this ticket.
