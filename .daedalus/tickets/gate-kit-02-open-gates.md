---
title: Gate kit 2: open (raised) gate variants
status: done
created: 2026-09-29
updated: 2026-09-29
---

Optional follow-up to gate-kit-01: `gate_top/bottom/left/right_open_01` — the same gate raised / drawn back so an unlocked-but-gated doorway still reads as a gateway. Blocked by: gate-kit-01-closed-gates. Only if the owner wants unlocked doors to show a gate at all (today an open door shows the bare door piece).

Acceptance criteria:
- [x] Four open variants derived from the closed gates in the same script, same palette and footprint (`raised` flag; 113 atlas frames)
- [x] Drawn for `edge.door.open === true` (`GateState` 'closed' | 'open' per side in `RoomSpec.gates`, set by `mazeLayout`; tested); the passage stays clearly passable
- [x] Reviewed on the sheet (`/art/kit-gates-x3.png`, middle room) and `/preview?scene=content` (unlocked door between the opened chest and the weathered room, `/art/kit-gates-open-board-x2.png`); approved by the owner 2026-09-29 ("ooh i like this")

2026-09-29 v2 (owner: logic right, open state needs to read at a glance): recessed darker opening + cast-shadow band behind the lifted gate, bronze bar tips; closed gates untouched.
