---
title: Fog of war 4: integration on the live board + tuning
status: todo
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-03-reveal-animation. Run the fog on the real board (`/` with the seeded event and `/preview`), tune the central config with the owner (opacity, speed, tint, drift), confirm every acceptance criterion of the spec, document the layer and config in `art/ROOM-KIT.md` (layering) and DECISIONS.

Acceptance criteria:
- [ ] All 15 acceptance criteria of the brief checked off in the spec with evidence (screenshots / scenes)
- [ ] Reveal triggers from real view updates (WebSocket nudge → new visited room) and from the admin reveal-all toggle
- [ ] Config values agreed with the owner and recorded; layering table updated; decision logged
