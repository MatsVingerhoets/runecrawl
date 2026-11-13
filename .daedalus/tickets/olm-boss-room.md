---
title: Give the Great Olm's boss room its own flair
status: doing
created: 2026-11-13
updated: 2026-11-13
---

The CoX and ToB boss rooms are copies of the Egyptian (ToA) one with a tint. Owner 2026-11-13: "each will need their own flair, the egyptian one has the marks on the wall … lets try the olm one first … we need to keep the walls and floors since every room uses these. but the interior and decoration of the walls and other stuff can be different." Agreed direction: the crystal cave has grown into the masonry. Owner: "all three pieces look good. shattering crystals is a good start. you can use rd for anything you like".

Acceptance criteria:
- [ ] Back wall: the eye / ankh / lotus panels replaced by crystals breaking out of the same wall stones; they light up green when Olm dies (the Egyptian panels' glow mechanism)
- [ ] Exit door: one big green crystal sealing the doorway that cracks and shatters in the door sequence
- [ ] Lights: the two braziers replaced by glowing crystal clusters with a slow pulse
- [ ] Wall stones and floor tile unchanged; the ToA room unchanged
- [ ] Each piece approved by the owner in the real room (live link), console clean
- [ ] Later, if wanted: pillars, dais, path

Notes:
2026-11-13: three RD takes ($0.42, PROMPTS 255–257, balance $0.403). Whole-room `image_edit` gave the direction but redrew the wall and is far too loud; `inpainting` ignored the input; the single-block take came back as a plain block (fits the wall — usable as the blank). Free direction mock built from those: `scripts/olm-room-mock.mjs` → `client/public/art/olm-room-wall-mock-v1.png`. Waiting for the owner's word on the direction and on more RD budget before further takes. The CoX room is the ToA art under `KIT_TINT.cox`; the work files are in tinted colours (as seen), so CoX-only parts must be drawn untinted or converted.
2026-11-13: owner on mock v1: "the crystals look very weird like their floating" — correct: upright floor-style clusters pasted flat on a vertical wall face, no base/crack/shadow. Mock v2 (`FOOT=1`): the clusters stand on the floor at the foot of the wall with a ground shadow → `client/public/art/olm-room-wall-mock-v2.png`. Rule for the real pieces: every crystal needs something to grow from (floor, ledge, a broken-open stone), never the flat wall face.
