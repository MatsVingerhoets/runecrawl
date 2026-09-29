---
title: Gate kit 1: closed tomb gates for the four doorways
status: doing
created: 2026-09-29
updated: 2026-09-29
---

Owner brief (2026-09-29): modular door assets — an ancient Egyptian tomb gate, barred / portcullis style, aged bronze or dark iron, worn and slightly corroded, sturdy, subtle Egyptian influence; strict flat orthographic, muted metal, no bright shine, no ornate fantasy look; fits the doorway openings of the approved room kit (`art/ROOM-KIT.md`) without redesigning the room. Assets `gate_top/bottom/left/right_closed_01` on the door-piece footprints (48×24, 48×16, 16×48 screen). A closed gate is drawn over the door piece on both ends of a locked edge (`edge.door.open === false`).

Acceptance criteria:
- [x] Four closed gates authored on the kit palette (`scripts/gate-kit.mjs`), bars ≥ 2 authored px, ≤ 8 colours, `content-check` PASS, outline the kit's joint brown
- [x] `roomParts(spec)` draws a gate over an open side's door piece when `spec.gates.<side>`; `mazeLayout` sets it from locked edges (tested, 107 tests)
- [x] Sheet `/art/kit-gates-x3.png` (room with four gated doorways) and `/preview` (locked bronze-key door) reviewed at 1× and 2×; gates sit in the opening, do not float, do not dominate
- [ ] Approved by the owner; `art/ROOM-KIT.md` gains a Gates section (done); `art/PROMPTS.md` logs the take (batch 9)
