---
title: Draw content sprites for the special rooms
status: done
created: 2026-10-01
updated: 2026-10-18
---

**Goal:** Every special room shows its own content sprite, made in the Board HD Retro Diffusion style (owner 2026-10-17: folded together with `board-hd-06`, so nothing is drawn twice).

**2026-10-17 change (owner: "fold them together is the way to go"):** the sprites are RD takes per `art/BOARD-HD.md` (content layer, item-icon richness, 1× density, RD output untouched), not hand-authored content-kit sprites; the content-kit palette / closed-mimic rules below are superseded. Order: Smith's Anvil first (one test take, estimate first), then one at a time with the owner's OK. Takes logged in `art/PROMPTS.md` batch 19.

**Description:** Owner brief 2026-10-01 and the owner art process: spec first, one sprite at a time approved in a real room, `art/CONTENT-KIT.md` is the strict reference, never whole painted rooms. `docs/DUNGEON-SYSTEMS.md` §10. The mimic chest's closed state must be identical to the normal chest (`content-kit-03`) so it cannot be spotted; only the revealed state differs.

**Functional requirements:**
- Sprites (one at a time, in this order unless the owner reorders): anvil, joker, shrine, altar, trial, vault door + interior, hall, mimic chest revealed (closed = existing `chest_closed`).
- Each sprite fits its slot from `CONTENT_SLOTS` (primary ≤ 48 × 40, contact point (80, 72); markers 16 × 16) and passes the kit rules (palette, outline, no shadows, anchor bottom centre).
- Vault door uses the gate kit's language (`gate-kit-01`), sized to the door pieces; the room is never altered for a sprite.
- Spec line per sprite in `art/CONTENT-KIT.md` (and `art/PROMPTS.md` if generated) before drawing.
- Retro Diffusion: estimate cost first and state it; a single test < $0.25 may go ahead, a batch needs owner OK; or author by script like `scripts/gate-kit.mjs`.

**Smith's room dressing — DROPPED (owner 2026-10-17: "get rid of both, it really does not fit. just keep the anvil"); the history below is kept for reference:**
- Owner: hand-drawn tools "not fitting at all … pixelated random stuff" next to the RD anvil → "use RD for this too", and "add more stuff … stuff in the corners, item stands, different kinds of racks".
- Props, each one RD take (`rd_pro__default`, expansion off, white background, RD anvil take 2 as reference image for style), $0.18 each:
  1. Tool rack on the back wall, top-right: tongs, hammers, a file and a chisel hanging on pegs (~28 × 32).
  2. Armour stand, left of the anvil: an OSRS-style iron platebody and full helm on a wooden stand (~24 × 36).
  3. Weapon rack, top-left corner: scimitars and longswords leaning in a wooden rack (~28 × 32).
  4. Quench barrel, bottom-right corner: a water barrel with iron hoops (~20 × 24).
  5. Bar stack, bottom-left corner: a small crate with OSRS metal bars (bronze, iron, steel, mithril, adamant, rune) (~24 × 20).
- Placement: new decor slots (top-left / top-right against the back wall, bottom-left / bottom-right in the floor corners, left of the primary), clear of the four door gaps and the hero's spot (bottom centre). Special rooms only; the anvil keeps the centre on its slab.
- Order: the tool rack first, approved in the room, then one prop at a time.
- First round 5 × $0.18 = $0.90 (+ retakes). Balance $8.11.

**Technical notes:**
- Register in `client/src/game/roomKit.ts` `CONTENT` + `resolveContent` (per kind role), atlas via `npm run art:build`; output in `art/gen/`.
- `content-check` must PASS; registry test in `roomKit.test.ts` enforces slot caps.
- Placeholders from `room-types-01` stay as the fallback when a sprite is missing (`hasArt`).

**Dependencies:** Blocked by: `room-types-01-kinds-and-view`

Acceptance criteria:
- [x] Spec lines written and each sprite approved by the owner in a real room before the next starts (anvil, joker + idle, shrine + flames, altar, vault, hall; 2026-10-18)
- [x] All sprites pass the slot-cap registry test (`WIDE_OBJECTS` / `TALL_OBJECTS` name the owner-approved exceptions)
- [x] Mimic closed state is pixel-identical to the normal chest — by construction: the mimic flag is server-only until revealed/detected (room-types-01), so an unrevealed mimic is drawn with `content_chest_01` itself; only the known mimic uses `content_mimic_f00` (roomKit.test.ts)
- [x] Shown with fog on `/` and `/preview`; verified with daedalus-browse screenshots (desktop + 390 px phone) at 1× and 2× zoom — 2026-10-18 on `/preview?scene=walk` (the real dev board): rooms under the mist show nothing, neighbours show their sprite dimmed like all content, the crypt's light stays in its room; 1280 and 1920 × 950 captures `/art/special-rooms-fog-{1280,crypt-1280,1920}.png`. Phone dropped (owner: desktop-first, no phone work)

**Test scenarios:**
- Given a missing sprite, then the room falls back to the placeholder label without errors.
- Given a ToA, CoX and ToB room, then each sprite reads on all three themes' floors.
- Given the room is fogged to 'known', then the sprite is hidden like other content.
- 2026-10-17: Anvil redone with the shrine recipe (owner) — `content_anvil_02` (RD take 4, 36 × 32, board shadow), in review.
- 2026-10-17: Owner: anvil stone "too high" → take 6, a short one-row plinth (`content_anvil_02` 40 × 35), in review.
- 2026-10-17: Owner: take 6's stone "even higher", no more credits → plinth cut short by hand, `content_anvil_03` 40 × 30, in review.
- 2026-10-17: Owner: take 6 base "even higher", wants shorter. RD edits (takes 7–8) did not lower it; take 4 restored; options (squat canvas / no base) put to the owner.
- 2026-10-17: Owner: cut the v5 anvil (take 4), not take 6 — same width/length, less height. `content_anvil_03` re-cut from take 4, 36 × 28, in review.
- 2026-10-17: Owner: height good, but "lengthier and a bit wider" (red box ~55 px). The anvil was lengthened by column repeats to 52 × 28; `WIDE_OBJECTS` lets it pass the 48-px slot. In review (v9).
- 2026-10-17: Owner: remove the stone altogether. `content_anvil_04` (50 × 22) is the long anvil without its stone, on the board shadow. In review (v10).
- 2026-10-17: Owner: the shadow was not aligned with the anvil. It is now centred under the feet (`SHADOW_FOOT`), v11, in review.
- 2026-10-17: **Smith's Anvil APPROVED** (owner: "yea this is good"): `content_anvil_04` with the shadow under its feet. Next: the Blood Altar.
- 2026-10-17: Shrine candle-flame loop (RD subtle motion, `content_shrine_f00…f07`), in review. Blood Altar take 1 not shown (crate-like); a revised prompt goes to the owner.
- 2026-10-18: **Shrine candle flames APPROVED** (owner: "that is so sick!").
- 2026-10-18: Blood Altar take 3 (`content_altar_01`, 40 × 34, references = wall corner + approved shrine), in review. Takes 1–2 not shown.
- 2026-10-18: **Blood Altar APPROVED** (owner: "ok yea thats actually cool").
- 2026-10-18: Vault hoard (`content_vault_01`, 48 × 42) and Hall trophy (`content_hall_01`, 42 × 43), first RD takes from owner-OK'd prompts, in review; `TALL_OBJECTS` allows up to 44 px.
- 2026-10-18: Vault take 1 rejected (on a dais). Take 2 has the treasure on the floor in stacks (`content_vault_02`, 42 × 33), in review.
- 2026-10-18: Owner: the vault stack looked like it was floating. It now has a contact shadow under every floor edge (`SHADOW_EDGES`), v3, in review.
- 2026-10-18: **Vault hoard (v3) and Hall trophy APPROVED** (owner: "they both look fantastic nice job").
- 2026-10-18: All ticket sprites are approved. 'trial' was superseded by the Hall of Champions, and the mimic's revealed sprite was done earlier. Floor check: every sprite on the four ToA floor variants, https://runecrawl-dev.matsv.me/art/special-rooms-floors-v1.png. The CoX/ToB theme check waits for those dungeons' own room kits (the live board shows ToA only, `LABYRINTHS_SHOWN = 1`).
- 2026-10-18: **Closed.** All sprites approved (anvil, joker + idle, shrine + flames, altar, vault, hall; the crypt in `crypt-06`). The Trial Chamber sprite is not needed (room removed 2026-10-16). The CoX / ToB floor check waits for those dungeons' room kits (the live board shows ToA only).
