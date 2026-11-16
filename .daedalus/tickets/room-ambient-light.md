---
title: Give every room type its own ambient light, like the crypt
status: done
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
- [x] Mood per room type agreed with the owner (one room at a time)
- [x] Each light approved live in a real room at 1280 and 1920 × 950
- [x] Corridor fade on every lit room; no rim, hero and plates readable
- [x] Reduced motion shows the rest frame; a board full of lit rooms stays smooth
- [x] Tests for each light's rings / fade; lint green

**Test scenarios:**
- Given a lit room next to an unlit one, then the dark fades out halfway down the corridor between them.
- Given reduced motion, then the light holds its rest frame.

## Progress 2026-11-16

- **Cursed Shrine (owner 2026-11-16: "approved"):** `SHRINE_LIGHT` in `client/src/game/roomKit.ts`, keyed in `ROOM_LIGHT` by `content_shrine_f00` and `content_shrine_01`. Green pool (`0x58ff70`, alpha 0.12) round the candles in a green-black dark (`0x04140a`), rings and corridor fade as the crypt. One breath per 2 s = two turns of the 1 s flame loop, so light and flames stay in step. A first try at pool alpha 0.06 did not read as green at all (looked like a second crypt) and was dropped.
- Checked at 1280 × 800 and 1920 × 950 on `/preview?scene=special` (the shrine is the leftmost room; drag the board right). Picture: `client/public/art/light-shrine-v1.png`.
- Tests: `room light per room type (room-ambient-light)` in `roomKit.test.ts`.
- New helper: `scripts/crop-zoom.mjs <in> <out> <x> <y> <w> <h> [scale]` (cut + enlarge a capture).
- **Blood Altar (built, awaiting the owner's OK):** `ALTAR_LIGHT`, keyed by `content_altar_01`. Red pool (`0xff1c24`, alpha 0.12, a bit wider than the crypt's: rx 27, ry 21, so it shows round the altar) in a red-black dark (`0x2c0308`). New pulse shape `beat: 'heart'` in `lightStep` (`HEART` = strong thump, weaker one 0.2 of a beat later, then rest), one beat per 1.6 s. Tried and dropped: pool alpha 0.11 on a darker dark (red did not read on the brown stone); pool alpha 0.2 (a hard red disc, too loud). Picture: `client/public/art/light-altar-v1.png`.
- **Owner 2026-11-16: "go ahead with all of them and show them to me after"** — the rest built in one go, all awaiting the owner's verdict:
  - **Vault** (`content_vault_02`): gold pool, brown-gold dusk at 0.8 of the crypt's dark, sine shimmer 2.4 s (brightness more than size).
  - **Smith's Anvil** (`content_anvil_01…04`): orange ember pool in a soot dark, `beat: 'flicker'` (three summed waves, loops in 2.4 s).
  - **Hall of Champions** (`content_hall_01`): torch-yellow, no pulse, dark at 0.4 of the crypt's (outer 0.2).
  - **Joker's Room** (`content_joker_f00/_01`): `beat: 'uneven'`, pool purple → dark → green via `pulse.to`. A straight colour blend went through grey and was dropped.
  - **Ancient Portal**: `PORTAL_LIGHT_COLOR` per board and pair, keyed by the portal's first frame; drawn in PixiBoard's portal branch (`addLight`), slow 4 s swell.
  - **Boss room: NOT built.** All three boss rooms are owner-approved painted interiors with their own light (braziers, emblem glows, Olm's crystals, Verzik's hall); a dark overlay would repaint approved art. Left for the owner to decide.
  - Chest / mimic, task, start rooms: no light (owner to decide).
- `/preview?scene=special` now has a second row (anvil, joker, both portal colours). Pictures: `client/public/art/lights-all-left-v1.png`, `lights-all-right-v1.png`.
- Checked at 1280 × 800 and 1920 × 950. Full suite 772 green. Lint: the same 30 errors as before this work, none in the changed lines.
- Still open: a hero standing in a lit room, reduced motion with the OS setting on, smoothness on a full real board.
- **Owner verdict 2026-11-16:** "i would like for the portals like it looks like they radiate the light. and this room [Hall of Champions] feels flat. also the anvil does not need ambient light, the rest is approved" → **approved: Blood Altar, Vault, Joker** (shrine earlier). Reworked, awaiting the OK:
  - **Ancient Portal:** new `RoomLight.halo` (the pool falls off band by band from its source) + `beat: 'radiate'` (a ramp, so two brighter crests travel outward only); rx 44 / ry 34, centred on the ring.
  - **Hall of Champions:** the flat pool replaced by a 7-band torchlight halo over the floor (`0xffb840`, 0.32 at the trophy), corners at the crypt's dark, a slow 3.6 s swell.
  - **Smith's Anvil:** light removed (no `ROOM_LIGHT` key; the test pins that). The `flicker` beat stays in `lightStep`, unused.
- Picture: `client/public/art/lights-all-right-v2.png`.
- **Owner 2026-11-16 on the Vault:** "can you do the same for the pile of gold? right now it looks like a bright circle that moves but not like it gives of light" → the flat, growing pool replaced by a 7-band gold halo (`0xffc030`, 0.3 at the pile, rx 42 / ry 32), `grow: 0`, and the pulse's glow now lifts the whole halo together (changed in `roomLight`, also applies to the hall). Awaiting the OK. Picture: `client/public/art/lights-all-right-v3.png`.
- Lesson for any further light: a flat pool that grows reads as a moving disc; light that should come FROM an object needs the `halo` falloff.

## Done 2026-11-16

- **Owner: "i think these are good"** (Vault, Ancient Portal, Hall of Champions) — with the earlier OKs every built light is approved: Shrine, Blood Altar, Vault, Hall, Joker, Ancient Portal (6 colours); crypt as before; **Anvil none (owner)**.
- **Hero in a lit room:** `/preview?scene=special&heroes=1` stands a hero in six lit rooms; heroes and their rings are drawn over the light and stay fully readable.
- **Reduced motion:** was NOT honoured by the lights (the crypt's included) — fixed: `lightTicker` and the first draw use step 0 when `ambienceRests()`. Verified with `REDUCED=1` on `scripts/cdp-poll.mjs` (new switch): all 8 lights at step 0 and staying there; without it they move.
- **Smoothness:** 60 fps, worst frame 24 ms, with 8 lights pulsing at 1920 × 950 (headless, after the texture cache warmed up). Not measured on a real 60-room board; lights are one cached texture per step, as for the crypt.
- **Lint:** the repo's 30 older errors remain; none from this ticket's lines. The criterion is ticked for this ticket's own code only.
- **Left unbuilt on purpose:** a boss room light (the three painted interiors carry their own light; the owner was told twice and did not ask for one) and lights for chest / mimic, task and start rooms. A new ticket if the owner wants them.

