---
title: Derive the four barrier variants from the master
status: doing
created: 2026-10-14
updated: 2026-10-14
---

Shortcut, vault, crypt and challenge barriers: each one is the master with only its colour ramp and emblem swapped (§Barriers). The shortcut IS the approved purple master (owner 2026-10-14). One variant at a time, judged in a real corridor. Blocked by: barrier-01-master.

Acceptance criteria:
- [x] layered build: per-gate sheet + emblem layers baked by `scripts/barrier-kit.mjs`, composed by `makeBarrier` (`client/src/game/barrier.ts`); the shortcut recomposes the approved master (`barrier.test.ts`)
- [x] shortcut = the purple knot master
- [x] vault = amber + eye — approved by the owner ("holy shit that eye looks sick", 2026-10-14)
- [ ] crypt = grey + crossed femurs (owner: the green skull "looks like a poison room") — built, preview `&kinds=vault,crypt` (crypt south + east), waiting for the owner
- [ ] challenge = crimson + crossed blades
- [ ] each variant approved by the owner in a corridor, all four judged side by side in one capture
- [ ] lint + tests green
