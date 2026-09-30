---
title: Refine the boss-defeat → hidden exit opening sequence
status: done
created: 2026-09-30
updated: 2026-09-30
---

Owner brief, 2026-09-30: the sequence works but the door opening feels too subtle and mechanically flat. Same room, same idea — make it feel like defeating the boss activated an ancient hidden mechanism. Builds on `boss-exit-door` (done) and the Warden crumble (`boss-teleport-05`).

Sequence: boss collapse → pause 300–500 ms → red orb activates clearly (stronger glow, brief flicker) 300–500 ms → mechanism jolt 150–250 ms (shake, dust/debris, low room vibration) → slab slides up 1200–1800 ms (slow start, steady middle, easing into open) revealing a dark passage → settle 200–300 ms → passage clearly visible and traversable.

Acceptance criteria:
- [x] Boss death and door activation feel causally connected (collapse → pause → orb → jolt → move)
- [x] The door opening feels heavy and ancient; never a flat constant-speed translate (eased, 1-px screen steps)
- [x] The red orb clearly signals the activation (stronger flare + flicker)
- [x] The dark exit becomes increasingly visible as the wall rises (darker passage)
- [x] Dust / falling chips / shake stay subtle and never obscure gameplay
- [x] The final open state reads clearly as the new exit
- [x] Existing room art and layout unchanged

Done 2026-09-30, awaiting the owner's verdict: pure timeline `exitDoorAt` + `slabLift` (trapezoid speed profile) + `EXIT_DOOR_AT` in roomKit.ts (tests for phase order, durations, stillness before the move, flicker, jolt/rumble/thud sizes, every 1-px frame, easing); `scripts/boss-kit.mjs` `exitDoor` now draws at screen size (sealed pixel-identical to before), darker passage; renderer adds the second flare layer, the lit seal eye (rides up with the slab), jolt burst, grit + falling chips, settle puff. Captures `/art/boss-door-sequence.png` (1.4 / 1.7 / 1.95 / 2.12 / 2.7 / 3.3 / 3.9 / 4.6 s), `/art/boss-door-grinding.png`.

Follow-up 2026-09-30 (owner "yes please"): most kills arrive via Dink while the tab is hidden or closed, so the death + door sequence now plays once per browser — the first time the room is seen open (`client/src/game/bossReplay.ts`, localStorage `rc:bossSeen:<board>:<team>:<room>`), waiting for a hidden tab to come back; the "continue?" prompt waits for it. Verified on `/preview?scene=boss-door&dink&hold[&hidden]`.
