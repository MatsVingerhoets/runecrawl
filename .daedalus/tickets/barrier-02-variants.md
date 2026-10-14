---
title: Derive the four barrier variants from the master
status: done
created: 2026-10-14
updated: 2026-10-14
---

Shortcut, vault, crypt and challenge barriers: each one is the master with only its colour ramp and emblem swapped (§Barriers). The shortcut IS the approved purple master (owner 2026-10-14). One variant at a time, judged in a real corridor. Blocked by: barrier-01-master.

Acceptance criteria:
- [x] layered build: per-gate sheet + emblem layers baked by `scripts/barrier-kit.mjs`, composed by `makeBarrier` (`client/src/game/barrier.ts`); the shortcut recomposes the approved master (`barrier.test.ts`)
- [x] shortcut = the purple knot master
- [x] vault = amber + eye — approved by the owner ("holy shit that eye looks sick", 2026-10-14)
- [x] crypt = grey + crossed femurs, the darker take — approved by the owner ("yea i like this a bit more", 2026-10-14; the bone-green skull was rejected as "a poison room")
- [x] challenge = crimson + crossed swords, points up — approved by the owner ("yea thats clean", 2026-10-14)
- [x] each variant approved by the owner in a corridor
- [x] all four judged side by side: `client/public/art/barrier-four-gates.png` + `/preview?scene=barrier&kinds=shortcut,vault,crypt,challenge` — owner: "MAN THIS IS SO SICK!"
- [x] lint + tests green
