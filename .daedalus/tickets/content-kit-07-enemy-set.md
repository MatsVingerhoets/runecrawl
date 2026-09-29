---
title: Content kit 7: reusable enemy asset set
status: todo
created: 2026-09-28
updated: 2026-09-29
---

Spec: `art/CONTENT-KIT.md`. Blocked by: content-kit-06-enemy-prototype, content-kit-10-content-renderer, **and the owner's boss-per-room list (2026-09-29: enemies must be recognisable OSRS bosses/monsters — the placeholder board's rats/skeletons/giants are stand-ins, so this list is not final).** Expand the approved prototype into the enemies the ToA board actually needs: giant rat, cave slime, hill giant, zombie, moss giant, skeleton, ghoul (`server/src/game/boards/placeholder.ts`). Same recipe for every one; batch cost estimated and OK'd in chat before generating. Relative scale between types (rat < skeleton < giants) intentional and written down.

Acceptance criteria:
- [ ] Every required enemy generated with the prototype recipe; no new rendering style, shared palette and outline treatment
- [ ] Apparent scale per enemy documented in the spec and enforced by the placement rules
- [ ] All enemies reviewed together in room scenes on `/preview` and the contact sheet; mismatches regenerated
- [ ] Task rooms show their enemy through the content renderer (task title → enemy name mapping, data-driven)
- [ ] Approved by the owner; prompts/costs logged
