---
title: Placement badge on the boss room
status: done
created: 2026-10-03
updated: 2026-11-27
---

**Goal:** A cleared boss room shows who placed 1st / 2nd / 3rd on the board itself, not only in the panel's standings line.

**Description:** Split from `boss-reward-02-placement-ui` (2026-10-03): feed line, standings and the held placement modal are done; the board visual waits for the owner's pick. Options offered: (a) a small pennant hanging from the boss room's top edge in the clearing team's colour with a gold / silver / bronze numeral, one per place; (b) a laurel / medal mark on the team's name plate; (c) both; (d) none, keep the text standings. Memory rule: board visuals are agreed one part at a time and the sprite is approved in a real room before anything else is built.

**Functional requirements:**
- One mark per standing (non-voided) clear, in place order, team colour + place metal.
- Voided clears drop their mark on the next view refresh.
- Readable at both board zoom levels (desktop only).

**Technical notes:**
- Data is already in `TeamView.bossStandings` (`shared/src/game/view.ts`).
- Drawing in `client/src/game/PixiBoard.tsx` with a new room-kit part (`client/src/game/roomKit.ts`), sprite via the retro-diffusion MCP (estimate the cost first) or hand-pixelled at kit scale.

**Dependencies:** Blocked by: owner's pick of the badge form.

Acceptance criteria:
- [ ] Owner picks the form and approves the sprite in a real boss room before the rest is built
- [ ] Marks match `bossStandings` (places, colours); voided clears disappear
- [ ] Verified with daedalus-browse screenshots (desktop: 1280 and 1920)

**Test scenarios:**
- Given two standing clears, when the board renders, then two marks show in place order with the right team colours.
- Given a voided clear, then its mark is gone after the next view.

2026-10-20 (layout discovery, owner): the placement shows as a gold / silver / bronze medal next to the team in the legend. It is built in `layout-03-legend-slain-and-medals`; a board mark in the boss room stays open.

2026-11-27 — CLOSED by the owner without a board mark (option d): the legend's gold / silver / bronze medals (`layout-03`) show the placements, and a new badge in the room would go against the "mark existing elements, not tags" rule. Nothing built; criteria above dropped, not met.
