---
title: Fog of war 5: integration on the live board + tuning
status: done
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-04-transitions. Run the system on the real board (`/` with the seeded event, `/preview`), tune `FOG` with the owner (cloud opacity / speed / layers / drift / tint, veil opacity / tint, durations), confirm all 15 acceptance criteria with evidence, document the layers in `art/ROOM-KIT.md` and the decisions in DECISIONS.md.

Acceptance criteria:
- [x] All 15 criteria checked off in the spec with screenshots / scenes
- [x] Transitions trigger from real view updates (WebSocket nudge) and the admin reveal-all toggle behaves (everything VISIBLE / DISCOVERED)
- [x] Config values agreed and recorded; layering table updated; decision logged

2026-09-29 — integration verified on `/` (real WebSocket updates, reveal-all toggle), evidence table in `art/FOG-OF-WAR.md` (criterion 4 flagged for the owner), layering table in `art/ROOM-KIT.md`, `cloudPuffCut` moved into `FOG`, reveal-all test. **Waiting on the owner:** sign-off on the `FOG` values, in particular the veil strength (0.65 leaves the neighbour's enemy sprite and label readable).

2026-09-29 — back to todo while fog-of-war-06 (revealed rooms, owner) changes the model; the sign-off on the `FOG` values happens after 06.

2026-09-29 — owner: "the mist looks good!" after walking the board with free move → the current `FOG` values are final (recorded in `art/FOG-OF-WAR.md`, Agreed values). Fog epic closed.
