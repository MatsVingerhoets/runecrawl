---
title: Document the Zelda doorway model and measure our kit against it
status: todo
created: 2026-10-13
updated: 2026-10-13
---

Owner 2026-10-13: stop iterating gate sprites; the doorway becomes an entity (four orientations) that different gate sprites slot into, built the way the NES Zelda dungeons solved it. Step 1 is a doc, no code: `art/DOORWAY.md`.

What the reference shows (owner's screenshot, zoomed): the doorway is a TUNNEL cut through the wall thickness — a black interior with two converging inner faces (pseudo-3D), the wall's inner frame line interrupted, a small ornament at each outer corner; the same design is rotated for all four sides; door types (open, locked, shutter, bombable) are sprites that fill the tunnel's room-facing MOUTH. Walls are 2 tiles thick and symmetric on all four sides, which is why one tunnel design works everywhere.

Acceptance criteria:
- [ ] `art/DOORWAY.md` describes the model: tunnel (mouth rect, converging faces, dark depth, corner ornaments), one design rotated four ways, door types as mouth fillers; annotated crops of the reference (perspective only — never its style or colours)
- [ ] our kit measured against it: north wall 24-px face vs 16-px tops elsewhere, door strip 48, corridor 80 = 18 wall + 44 floor + 18 wall, where the mouth would be per side
- [ ] the gaps listed (asymmetric walls, thin wall depth, gate drawn face-on in a top-down doorway) with the options for ticket doorway-02
- [ ] owner has read it and agreed on the model
