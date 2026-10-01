---
title: Draw the modal title plaque, divider and buttons
status: doing
created: 2026-10-01
updated: 2026-10-01
---

Part 2 of the modal art: the title plaque, the sprite corner ticks + faint neutral halo, the description panel, the divider with its small diamond, and the buttons (primary Use item: red with brass edge; secondary Cancel: dark brown; disabled state; pressed / focus states). Same rules as `item-modal-01-panel-frame`.

Acceptance criteria:
- [x] Plaque, description panel, divider and three button states authored, stretchable to any text width (generated at real size; + pressed and focus)
- [x] Disabled Use item reads as disabled without relying on colour alone (flat, diagonal hatch, dim text without shadow, not-allowed cursor, reason line under it)
- [ ] Shown in the approved frame on `/preview?scene=item-modal` (desktop + 390 px); owner approves

**Progress 2026-10-01:** one part at a time. 1) Name plaque drawn for review: `plaqueArt` in `client/src/game/modalFrame.ts` (chamfered, 2-px brass trim lit top-left, dark inner line, light parchment, four corner rivets), `ModalPlaque` in `ModalFrame.tsx` (shared `PixelBox`: art generated at the box's real size, canvas ×2; the frame snaps to whole screen px — a centred box landed on .5 px), Jersey 10 30 px (3× its grid), long names wrap. Captures `/art/modal-plaque-desktop.png`, `/art/modal-plaque-zoom.png`, `/art/modal-plaque-phone.png`. Plaque approved (owner: "it looks great!"). 2) Sprite stage drawn for review: `stageArt` (dithered halo P → L → page, 7-px corner ticks) + `ModalSprite` (160 × 140, icon ×5 = 120 px); capture `/art/modal-sprite-zoom.png`. Stage approved (owner: "looks good"; halo stays faint, no extra palette tone). 3) Description panel drawn for review: `panelArt` (recessed: crack-brown outline, 1-px cut corners, shaded top/left, lit bottom/right, aged field) + `ModalPanel`, Jersey 10 20 px; capture `/art/modal-panel-zoom.png`. Panel approved (owner: "that looks good"). 4) Divider + question drawn for review: `dividerArt` (engraved crack-brown line with a lit row, dotted fade at the ends, 7 × 7 brass diamond) + `ModalDivider`, "Use this item now?" in Jersey 10 20 px; capture `/art/modal-divider-zoom.png`. Divider approved (owner: "looks good continue"). 5) Buttons drawn for review: `buttonArt(look, pressed)` + `ModalButton` (Use item red / brass trim, Cancel dark brown / dark brass, disabled hatched stone; pressed sinks the bevel + label 4 px; keyboard focus = 2-px joint-brown ring — a parchment ring vanished on the page). Captures `/art/modal-buttons-zoom.png`, `-disabled-focus-zoom`, `-desktop`, `-phone`; preview params `off=1`, `pressed=1`.

**Changed 2026-10-01 (owner: "the buttons are bulkier than i'd like can you match them more to the design"):** slimmer, like the reference — about 2/3 of the modal width (`min(272px, 80%)`) and centred, 44 px tall (the touch minimum), a bright brass ring on both buttons (Cancel too) with a thin dark line inside, 2-px cut corners, a 1-px top light and 1-px bottom shade instead of the 2-px dark band, and the 30-px label without its drop shadow. Waiting for the owner's OK to close.
