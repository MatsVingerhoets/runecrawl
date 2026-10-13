---
title: Make gates a kind that slots into the doorway mouth
status: todo
created: 2026-10-13
updated: 2026-10-13
---

Blocked by: doorway-03-doorway-entity. A `GateKind` registry (`iron_portcullis` first) with sprites `gate_<kind>_<side>_<state>_01` sized exactly to `DOORWAY_MOUTH[side]`; `mazeLayout` sets `{ kind, state }` per locked edge (one gate per passage on the closed-room side stays); `PixiBoard` draws doorway, then gate. The old `GATE_*` constants and `gate_*_01` pieces are retired here.

Acceptance criteria:
- [ ] `GateKind` type + registry in `shared/` or `roomKit.ts`; manifest groups gate sprites by kind
- [ ] the iron portcullis re-authored INTO the mouth (closed + open, four sides) — same warm iron, nothing drawn outside the mouth
- [ ] `mazeLayout.test.ts` covers kind + state per edge; `roomKit.test.ts` covers the gate rect = the mouth
- [ ] `/preview?scene=gates` shows every side × state in the new doorways; lint + tests green
