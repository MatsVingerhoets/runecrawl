---
title: Add Bone Fragments and the Bone Key
status: doing
created: 2026-10-11
updated: 2026-10-11
---

Monster Rooms in a crypt labyrinth drop Bone Fragments; three forge into the Bone Key. Spec: `docs/DUNGEON-SYSTEMS.md` §7a. Until the crypt generator exists (crypt-05), the placeholder board names its crypt labyrinths in `crypt.relics`.

Acceptance criteria:
- [ ] `bone-fragment` and `bone-key` in the registry as progression items: no pool, not stealable / sealable, no anvil / joker
- [ ] a completed Monster Room drops a fragment with `crypt.fragmentChance` (seeded), only in crypt labyrinths, cap 3 fragments or 1 key, none after the key or once the crypt is opened
- [ ] the third fragment forges into the key at once; both vanish when the team enters the next labyrinth
- [ ] hotbar shows one fragment stack, then the key; feed line on the forge
- [ ] engine + server tests for drop, cap, forge, vanish; lint + tests pass
