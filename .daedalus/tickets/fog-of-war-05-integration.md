---
title: Fog of war 5: integration on the live board + tuning
status: doing
created: 2026-09-29
updated: 2026-09-29
---

Spec: `art/FOG-OF-WAR.md`. Blocked by: fog-of-war-04-transitions. Run the system on the real board (`/` with the seeded event, `/preview`), tune `FOG` with the owner (cloud opacity / speed / layers / drift / tint, veil opacity / tint, durations), confirm all 15 acceptance criteria with evidence, document the layers in `art/ROOM-KIT.md` and the decisions in DECISIONS.md.

Acceptance criteria:
- [ ] All 15 criteria checked off in the spec with screenshots / scenes
- [ ] Transitions trigger from real view updates (WebSocket nudge) and the admin reveal-all toggle behaves (everything VISIBLE / DISCOVERED)
- [ ] Config values agreed and recorded; layering table updated; decision logged
