---
title: Give every room type its own ambient light, like the crypt
status: doing
created: 2026-10-18
updated: 2026-11-16
---

**Goal:** Each room type has its own mood on the board: a coloured light pool round its subject, dark towards the walls, and a slow pulse, the way the crypt's breathing light lifted that room.

**Description:** Owner, 2026-10-18: "adding ambient stuff to the other rooms like we did with the skeleton room". The crypt (`crypt-06`) got a board-drawn `ROOM_LIGHT` that the owner called "perfect": stepped dark rings from the walls, a pale pool round the sarcophagus breathing over 3.2 s, and the dark fading out over half of each door corridor so it never stops abruptly. This ticket gives the other rooms the same treatment, **one room at a time, each approved live** (`/preview?scene=special` and the dev board; memory `motion-show-live`). It is all code and free: no RD spend unless a room needs a new effect sprite.

**Functional requirements:**
- A light per room type, keyed by its content sprite like the crypt's (`ROOM_LIGHT`). Proposed moods, to be agreed with the owner per room before building:
  - **Cursed Shrine:** sickly green glow from the candles, a faint flicker in step with the flame loop.
  - **Blood Altar:** deep red pool, a slow heartbeat pulse.
  - **Vault:** warm gold pool over the treasure, a gentle shimmer.
  - **Smith's Anvil:** orange forge-ember glow, a low flicker.
  - **Hall of Champions:** warm torch-yellow, steady and bright, little dark.
  - **Joker's Room:** a purple/green pool, slightly uneven pulse.
  - **Ancient Portal:** the portal's own colour, a slow swirl-like pulse.
  - **Boss room:** a heavy dark with a cold rim, the strongest dark of all.
  - **Chest / mimic, task, start rooms:** owner to decide (maybe none, so special rooms stand out).
- The dark fades out in the door corridors exactly like the crypt (`LIGHT_FADE`), never as a rim around the room.
- Lights never hide the hero, plates, fog or board marks; the hero stays readable in every room.
- Lights that pulse stay subtle (the crypt's `grow` 0.18 / `glow` 0.035 is the reference) and respect `prefers-reduced-motion` (rest frame only).

**Technical notes:**
- Reuse `RoomLight` / `roomLight` / `lightStep` in `client/src/game/roomKit.ts` and PixiBoard's cached light textures (`lightObjs`, `lightTicker`); add only what a mood needs (e.g. a `flicker` shape next to `pulse`, a tinted `dark`).
- `scripts/room-shot.ts` already draws lights (`LIGHT_STEP=n`) for offline checks; tests in `roomKit.test.ts` like the `room light (crypt-06)` block.
- Performance: one cached texture per (sprite, spot, doors, step), as for the crypt; check a board full of lit rooms stays smooth.

**Dependencies:** none (the crypt light is in).

Acceptance criteria:
- [ ] Mood per room type agreed with the owner (one room at a time)
- [ ] Each light approved live in a real room at 1280 and 1920 × 950
- [ ] Corridor fade on every lit room; no rim, hero and plates readable
- [ ] Reduced motion shows the rest frame; a board full of lit rooms stays smooth
- [ ] Tests for each light's rings / fade; lint green

**Test scenarios:**
- Given a lit room next to an unlit one, then the dark fades out halfway down the corridor between them.
- Given reduced motion, then the light holds its rest frame.

## Progress 2026-11-16

- **Cursed Shrine (built, awaiting the owner's OK):** `SHRINE_LIGHT` in `client/src/game/roomKit.ts`, keyed in `ROOM_LIGHT` by `content_shrine_f00` and `content_shrine_01`. Green pool (`0x58ff70`, alpha 0.12) round the candles in a green-black dark (`0x04140a`), rings and corridor fade as the crypt. One breath per 2 s = two turns of the 1 s flame loop, so light and flames stay in step. A first try at pool alpha 0.06 did not read as green at all (looked like a second crypt) and was dropped.
- Checked at 1280 × 800 and 1920 × 950 on `/preview?scene=special` (the shrine is the leftmost room; drag the board right). Picture: `client/public/art/light-shrine-v1.png`.
- Tests: `room light per room type (room-ambient-light)` in `roomKit.test.ts`.
- New helper: `scripts/crop-zoom.mjs <in> <out> <x> <y> <w> <h> [scale]` (cut + enlarge a capture).
- Next room after the OK: Blood Altar (deep red, slow heartbeat), then Vault, Anvil, Champions, Joker, Portal, Boss.

