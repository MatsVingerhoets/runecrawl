---
title: Corridor kit 0: corridor specification
status: done
created: 2026-09-28
updated: 2026-09-28
---

Owner, 2026-09-28: rooms must not touch; connected neighbours get a short straight corridor. Rules added to `art/ROOM-KIT.md` (Corridors section): 48px gap (30% of the room), grid pitch 208, corridor 80 across (16 wall + 48 floor + 16 wall), horizontal/vertical only, transitions over the ends, overlays at the edges, fog from the two rooms.

Acceptance criteria:
- [x] Spec section defines gap, pitch, corridor sizes, transition placement, overlay limits, fog and layering
- [x] Naming added: corridor_horizontal/vertical_NN, corridor_transition_<end>_NN, overlay_corridor_<what>_NN
- [x] Existing room tickets adjusted (7, 8, 10, 11, 13 name the corridor impact)
