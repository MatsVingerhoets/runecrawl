---
title: Draw content sprites for the special rooms
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** Every special room shows its own content sprite drawn through the content kit, replacing the placeholder labels and markers.

**Description:** Owner brief 2026-10-01 and the owner art process: spec first, one sprite at a time approved in a real room, `art/CONTENT-KIT.md` is the strict reference, never whole painted rooms. `docs/DUNGEON-SYSTEMS.md` §10. The mimic chest's closed state must be identical to the normal chest (`content-kit-03`) so it cannot be spotted; only the revealed state differs.

**Functional requirements:**
- Sprites (one at a time, in this order unless the owner reorders): anvil, joker, shrine, altar, trial, vault door + interior, hall, mimic chest revealed (closed = existing `chest_closed`).
- Each sprite fits its slot from `CONTENT_SLOTS` (primary ≤ 48 × 40, contact point (80, 72); markers 16 × 16) and passes the kit rules (palette, outline, no shadows, anchor bottom centre).
- Vault door uses the gate kit's language (`gate-kit-01`), sized to the door pieces; the room is never altered for a sprite.
- Spec line per sprite in `art/CONTENT-KIT.md` (and `art/PROMPTS.md` if generated) before drawing.
- Retro Diffusion: estimate cost first and state it; a single test < $0.25 may go ahead, a batch needs owner OK; or author by script like `scripts/gate-kit.mjs`.

**Technical notes:**
- Register in `client/src/game/roomKit.ts` `CONTENT` + `resolveContent` (per kind role), atlas via `npm run art:build`; output in `art/gen/`.
- `content-check` must PASS; registry test in `roomKit.test.ts` enforces slot caps.
- Placeholders from `room-types-01` stay as the fallback when a sprite is missing (`hasArt`).

**Dependencies:** Blocked by: `room-types-01-kinds-and-view`

Acceptance criteria:
- [ ] Spec lines written and each sprite approved by the owner in a real room before the next starts
- [ ] All sprites pass `content-check` and the slot-cap registry test
- [ ] Mimic closed state is pixel-identical to the normal chest
- [ ] Shown with fog on `/` and `/preview`; verified with daedalus-browse screenshots (desktop + 390 px phone) at 1× and 2× zoom

**Test scenarios:**
- Given a missing sprite, then the room falls back to the placeholder label without errors.
- Given a ToA, CoX and ToB room, then each sprite reads on all three themes' floors.
- Given the room is fogged to 'known', then the sprite is hidden like other content.
