---
title: Animations 1: chest opening with the item bursting out
status: doing
created: 2026-09-29
updated: 2026-10-22
---

Owner, 2026-09-29: board moments get animations. First: opening a chest. Sequence (owner): the lid opens → the item comes up out of the chest (with pixel-art particles) → it moves to the centre of the screen and grows big, under the title **"You have found <item>!"** → the player clicks a button to proceed → the card closes and the item is simply in the inventory hotbar (no fly-to-slot animation). Build a small reusable board-animation layer (above tokens, below chrome) so later moments reuse it. Needs item icons (`item-icons-01`); the item lands in the hotbar (`inventory-hotbar`).

Acceptance criteria:
- [x] Animation layer in the Pixi board (`scene.fx`, over the world, under the speech bubble); the game state updates at once (the animation never delays or blocks logic)
- [x] Chest opening: the chest shows open, the item rises out of its inside (rows cropped at the inside's bottom line), sparks in the item's rarity palette on the kit's 2-px grid, then the modal's sprite flies from that spot to the centre and grows (`chestBurst.ts`, `PixiBoard` burst, `FoundModal` fly-in)
- [x] Centre card from the item-modal kit: item name plaque, big sprite with the Item Showcase, rarity, description, "You found a Smoke Bomb!", button "Into the bag"; several items → a list; empty → "The chest is empty"
- [x] The button (or Escape) closes the card; the item is already in the bag, no second animation
- [x] Triggered by the real open-chest response (App `onOpenChest`) and in the walk preview; the mimic keeps its bubble line
- [x] Shots mid-animation at 1280 (`scripts/burst-strip.mjs`); full suite 703 tests
- [ ] Owner approves the motion live

**Note 2026-10-03:** the trigger exists — tapping the own room opens the chest (`hud-02`, `onHere` in `PixiBoard`, `onOpenChest` in `App.tsx`); the hero's bubble line ("A Smoke Bomb! Into the bag." / empty-chest line) is the stop-gap this ticket replaces with the lid + rise + centre card. Owner-agreed order: HUD track (`hud-03`, `hud-04`) → `item-icons-01` → this ticket.

**Plan 2026-10-22 (owner: "continue with the next ticket"):** the centre card is now built from the item-modal kit (ModalFrame, plaque, ModalSprite with the Item Showcase, panel, button), like the reward modal. Sequence: the chest swaps to its open sprite as the view updates → the item's icon rises out of the chest on the board with pixel sparks in the item's rarity palette (~0.7 s, world px, nearest-neighbour) → the found-item modal opens and its big sprite flies in from the icon's spot on the board → "Into the bag" closes it; the item is already in the hotbar. Replaces the hero's bubble line for a normal chest; mimic and empty-chest bubbles stay. Reduced motion: no rise, the modal opens at once. Show it live on `/preview?scene=walk` (tap a chest room you stand in).

Built 2026-10-22: `useChestFind` (client/src/game/useChestFind.ts) drives both screens. Timing: rise 560 ms, hand-off at 760 ms, fly 480 ms. The rising icon is 32 world px (the chest's width). Reduced motion: no rise or fly, the modal opens at once. Live: https://runecrawl-dev.matsv.me/preview?scene=walk&room=sewers-0-2 (tap your own room; other chest rooms: sewers-3-3, sewers-5-6, sewers-6-4; "start over" resets).

2026-10-22: owner: "a good start but im not sure if im a fan of the animation, can you give me some options? or should we use RD for this?" Four styles to compare live (`chestBurst.ts` BURST_STYLE, walk preview `&burst=`): A rise (as built), B rattle and pop (the closed chest rattles, the item jumps past its rest with a ring of light), C light beam (rattle, a column of light, the item floats up slowly), D flash (rattle, ring + sparks, no item on the board: the modal's sprite grows from the chest). RD option offered for the lid itself (custom_action on the closed chest, $0.25 a take; the chest is only 16 × 12 art px) — prompt awaiting the owner's review, nothing generated.

2026-10-22: owner wants all four styles plus the RD lid side by side — "or should we first create the new chest in the new design?" Proposed: yes, the HD chest first (`board-hd-06`: closed via rd_pro__default $0.18 a take, room as reference; then the lid-opening animation from the approved closed chest via RD custom_action $0.25, whose last frame is the open chest, so open and animation match), then a side-by-side page of the styles on the new chest. Waiting for the owner's go and the prompt review.

2026-10-23: the HD chest is in (board-hd-06: `content_chest_05` closed, approved) and its RD lid opening approved (owner: "i like this one"; PROMPTS batch 19 row 51). The board plays it: `content_chest_open_f00…f05` (26 × 27, cropped like the closed chest), f05 = the open chest (`chestOpen`). `chestBurst.ts`: `LID_MS` (5 × 90 ms) after the style's rattle (now ±1 px), `openAt` starts the rise / sparks / beam / flash, hand-offs + LID_MS; `lidFrame`. PixiBoard: the HD chest's inside (glow rows 9–13, columns 4–22), the lid frames on the burst's overlay, shut from the tap on (no open-chest flash while the icon loads); rising icon 24 px. Capture `/art/chest-open-board-pop.png`. Next: the owner picks a style on https://runecrawl-dev.matsv.me/preview?scene=chestfx. Open point: a dark item (smoke bomb) is hard to see rising over the dark floor in styles without light.
