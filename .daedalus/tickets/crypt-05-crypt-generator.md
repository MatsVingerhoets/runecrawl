---
title: Place crypts in the generated labyrinths
status: done
created: 2026-10-11
updated: 2026-10-11
---

The generator puts one crypt on a dead end behind a bone door in each labyrinth listed in `crypt.relics` (dev: labyrinths 1 and 2, none in the third). Spec: `docs/DUNGEON-SYSTEMS.md` §7 + §7a.

Blocked by: room-types-02-generator-distribution, crypt-04-crypt-room.

Acceptance criteria:
- [x] exactly one crypt per listed labyrinth, none elsewhere; deterministic per seed
- [x] always a dead end behind a bone door; the validator exempts it like the vault and the keyless route to the teleport never needs it
- [x] generator + validator tests; lint + tests pass

**Done 2026-10-11** inside `room-types-02` (generator + validator tests). The bone door opens once `crypt-04` wires the Bone Key.
