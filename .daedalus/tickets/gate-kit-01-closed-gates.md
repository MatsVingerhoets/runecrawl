---
title: Gate kit 1: closed tomb gates for the four doorways
status: done
created: 2026-09-29
updated: 2026-09-29
---

Owner brief (2026-09-29): modular door assets — an ancient Egyptian tomb gate, barred / portcullis style, aged bronze or dark iron, worn and slightly corroded, sturdy, subtle Egyptian influence; strict flat orthographic, muted metal, no bright shine, no ornate fantasy look; fits the doorway openings of the approved room kit (`art/ROOM-KIT.md`) without redesigning the room. Assets `gate_top/bottom/left/right_closed_01` on the door-piece footprints (48×24, 48×16, 16×48 screen). A closed gate is drawn over the door piece on both ends of a locked edge (`edge.door.open === false`).

Acceptance criteria:
- [x] Four closed gates authored (`scripts/gate-kit.mjs` v3: desaturated iron set + kit stone frame), bars ≥ 2 authored px, ≤ 9 colours, `content-check` PASS, outline the kit's joint brown
- [x] `roomParts(spec)` draws a gate over an open side's door piece when `spec.gates.<side>`; `mazeLayout` sets it from locked edges (tested, 107 tests)
- [x] Sheet `/art/kit-gates-x3.png` / `-x2.png` (room with four gated doorways) and `/preview` (locked bronze-key door, `/art/kit-gates-board-x2.png`) reviewed at 1× and 2×; gates sit in the opening, do not float, do not dominate
- [x] Approved by the owner 2026-09-29 (v3: "that's more like it"); `art/ROOM-KIT.md` Gates section; `art/PROMPTS.md` batch 9

2026-09-29 (owner): v1 rejected — top gate read as a wooden lattice, side gates as ladders, metal too close to the sandstone. **v2 = heavy portcullis with a sandstone doorway frame** (spec in the brief: 4–6 thick bars, 1–2 crossbars, lighter bronze edges, substantially darker than the stone, no grid, no ornament). Top gate redone first (`portcullis()` in `scripts/gate-kit.mjs`, 32×12 with the frame; `GATE_FRAME = 8` screen px in roomKit.ts); bottom and side gates follow the same design once the top gate is approved.

2026-09-29 v3 (owner: v2 still sandstone-coloured): metal moved to a desaturated charcoal-brown set, all four orientations regenerated (side gates = bars along the doorway in a stone frame above/below), rects grown by `GATE_FRAME` on every side.
