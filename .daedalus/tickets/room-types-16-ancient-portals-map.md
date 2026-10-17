---
title: Show Ancient Portals on the board
status: done
created: 2026-10-01
updated: 2026-10-17
---

**Goal:** Ancient Portal rooms are visible on the board as unknown or activated portals, and the team picks a travel destination directly on the board.

**Description:** Owner brief 2026-10-01: Ancient Portal travel is controlled and deterministic. `docs/DUNGEON-SYSTEMS.md` §7 ancient-portal row. It must not read as the boss teleport (`art/PORTAL.md`): it reuses the portal-01 art with a different tint/state, and the owner approves the variant in a real room before it ships (one sprite at a time).

**Functional requirements:**
- Sprite variant: `portalPart()` with an Ancient tint / dormant state; dormant (seen, not activated) vs active (activated by this team).
- Fog: an activated portal room stays known (outline + portal) even when it is far from the team.
- In an active portal room with ≥ 1 other active portal: "Travel" opens `sys-12-board-target-mode` with the valid destinations highlighted; others greyed with a reason on hover/tap.
- Confirm step names the destination; travel plays an out effect at the departure and an in effect at the arrival (reuse the portal fade); camera follows.
- Text board (`TextBoard.tsx`) lists active portals and a travel action.

**Technical notes:**
- `client/src/game/roomKit.ts` `portalPart()` (portal-03) + tint parameter; `client/src/game/PixiBoard.tsx` `roomContent(..., portal)` with the variant.
- Fog: `client/src/game/fog.ts` `fogCells` keeps active portal rooms at 'known'; server view (`room-types-15`) sends them.
- Tint values in `art/PORTAL.md` (new "Ancient variant" section) after owner approval; not hardcoded twice.

**Dependencies:** Blocked by: `room-types-15-ancient-portals-engine`, `sys-12-board-target-mode`

Acceptance criteria:
- [ ] Owner approves the ancient tint/state in a real room next to a teleport room
- [ ] Dormant vs active rendering + active portals stay visible through fog (fog/layout tests)
- [ ] Destination picker highlights only valid portals; confirm triggers travel
- [ ] Out/in effect plays without frame drops; verified with daedalus-browse screenshots (desktop + 390 px phone), console clean

**Test scenarios:**
- Given two active portals in different board corners, then both remain visible after the team walks away.
- Given a teammate travels, then this device animates the token out and in after the nudge.
- Given a reload mid-labyrinth, then active portals show active without replaying the effect.
- Given zoomed out, then the portal still reads as a portal and not as the boss teleport.

2026-10-16: owner picked the item flow (A) and travel before art (A). BUILT: modal Travel → hero "Which portal?" → the awake portals outlined on the board (camera zooms out to frame far ones) → modal confirm naming the direction → "Through the portal!". Preview: `/preview?scene=walk&room=catacombs-6-2&awake=catacombs-1-1`. Open: the Ancient Portal sprite (owner approves one take in a real room next to the boss portal); desktop only now (owner: no phone work), so the 390 px check is dropped.
- 2026-10-16: owner: travel "works nicely". Sprite candidate 1 (grey stone + jade recolour of the boss portal) in place, awaiting the owner.
- 2026-10-16: owner: "thats sick" → per-board colours (ToA brown, CoX green, ToB dark red), awaiting the owner.
- 2026-10-17: owner: "yea theyre nice" → per-board colours APPROVED; ticket done. A sleeping look for seen-but-not-woken portals was offered, not asked for.
