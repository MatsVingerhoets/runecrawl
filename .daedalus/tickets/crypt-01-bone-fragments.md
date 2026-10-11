---
title: Add Bone Fragments and the Bone Key
status: done
created: 2026-10-11
updated: 2026-10-11
---

Monster Rooms in a crypt labyrinth drop Bone Fragments; three forge into the Bone Key. Spec: `docs/DUNGEON-SYSTEMS.md` §7a. Until the crypt generator exists (crypt-05), the placeholder board names its crypt labyrinths in `crypt.relics`.

Acceptance criteria:
- [x] `bone-fragment` and `bone-key` in the registry as progression items: no pool, not stealable / sealable, no anvil / joker
- [x] a completed Monster Room drops a fragment with `crypt.fragmentChance` (seeded), only in crypt labyrinths, cap 3 fragments or 1 key, none after the key or once the crypt is opened
- [x] the third fragment forges into the key at once; both vanish when the team enters the next labyrinth
- [x] hotbar shows one fragment stack, then the key; feed line on the forge
- [x] engine + server tests for drop, cap, forge, vanish; lint + tests pass

Done 2026-10-11: `shared/src/game/crypt.ts` (`boneDropOn`, `cryptRelic`), registry `carried` items, `crypt` rules, `TeamState.crypts`, vanish in the engine's arrival, `grantRoomRewards` logs `source: 'bone'` rows → feed line. Icons are the unknown placeholder until crypt-06.
