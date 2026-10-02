---
title: Add Swap Stone
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** A Swap Stone swaps the map positions of the user's team and a chosen rival team in the same labyrinth.

**Description:** Owner brief 2026-10-01: swap map positions with another team; both resulting positions must be valid; Portal Anchor blocks it. Spec §3 row 18 (legendary, hostile relocation), §4 resolution chain.

**Functional requirements:**
- Target: another team of this event whose `currentRoom` is in the same labyrinth as the user's; the picker lists only those teams (without revealing their room when rivals are 'in-sight').
- Both rooms must be swap-eligible: not boss, not teleport, not vault, not an active Trial/Hall attempt room for the occupant; and both teams must not be `finished`. Otherwise rejected, item kept.
- Resolution (spec §4): validate → consume → target's Portal Anchor (blocks, consumed) → Shield (blocks, consumed). Mirror Charm never triggers (a reflected swap is the same swap).
- Applied: both teams arrive in the other's room via `relocate` (progress reset for both, `previousRoom` set, pending rewards auto-resolve, encounters cleared).
- Blood Contracts on either team stay with that team.

**Technical notes:**
- Registry entry `swap-stone` (legendary, sabotage pool with `itemWeights['swap-stone']` 0.5, `stealable` false, `target: 'team'`, `hostile: 'relocation'`); handler `server/src/game/items/swap-stone.ts`.
- Uses `sys-05` hostile resolution; mirror step skipped by the `relocation` flag.
- Race safety: `withTeamStates(db, [user, target])` locks both `team_state` rows in team-id order; eligibility is re-checked inside the lock (a team that moved since the picker opened gets a fresh check).
- `item_events` outcome `applied | blocked:portal-anchor | blocked:shield`; feed for both teams (`hostile.revealAttacker`); visual hook `sys-15` (both tokens swap).

**Dependencies:** Blocked by: `sys-05-hostile-resolution`

Acceptance criteria:
- [x] Applied swap moves both teams, resets both progress, sets both `previousRoom` (`shared/src/game/swap.test.ts`, `server/src/game/items/swap-stone.test.ts`)
- [x] Anchor blocks before Shield; only the blocking item is consumed; Mirror untouched (test; the chain itself is sys-05's `resolveHostile`)
- [x] Rejected with item kept: own team, other labyrinth, boss / teleport room on either side, finished team, same room, trial room (tests; vault / Hall rooms do not exist yet — add their kinds to `NOT_SWAPPABLE` in `shared/src/game/swap.ts` with `room-types-*`)
- [x] Concurrent swap vs. target's own move: no lost update, outcome consistent (test with two parallel transactions; the lock order itself is `teamStates.test.ts`)
- [x] Picker + outcome verified with daedalus-browse: `/art/swap-stone-confirm.png` (modal names the team), `/art/swap-stone-swapped.png` (both tokens swapped, hero: "Swapped! We stand where they stood, and they where we did."), `/art/swap-stone-anchored-phone.png` ("Their Portal Anchor held them in place."). The feed lines are `sys-11`
- [x] Both teams nudged over WS (`teams` = both ids); `/api/game` after the live swap showed the swapped positions

**Test scenarios:**
- Given team A mid-task and team B in a completed room, when A swaps with B, then A arrives in B's room (done only if A itself completed or bypassed it) and B lands in A's incomplete room with 0 progress.
- Given B holds Portal Anchor and Shield, then only the Anchor is consumed and nothing moves.
- Given B holds only a Mirror Charm, then the swap applies and the charm stays.
- Given B is in the teleport room, then rejected before consume.
- Given A and B swap each other at the same instant, then one transaction wins, the other re-validates and still applies on the new positions or rejects.

**Notes (2026-10-02, done):**
- Rules in `shared/src/game/swap.ts`: `swapReason(board, user, other)` (finished teams, other labyrinth, same room, boss / teleport room on either side, an active trial room on either side) and `swapTeams` (both via `relocate`, so arrival rules apply: done on arrival only if that team itself completed or bypassed the room). Handler `server/src/game/items/swap-stone.ts` validates under both row locks (a team that moved since the picker opened gets a fresh check).
- The picker lists same-labyrinth rivals only: `TeamToken.labyrinth` (new, a coarse public fact set in `allTeamTokens`) is what `hotbarAction` filters on for relocating items; rivals elsewhere give `ITEM_REASONS.noRivalHere` ("No rival team in this labyrinth to swap with."). Their room stays hidden as before.
- A malformed team id in a `use-item` target is now a refusal ('no such team in this event'), not a Postgres error.
- Live check with a temporary rival "Ghouls" placed in `sewers-1-3` (deleted afterwards; the owner's team was put back in `sewers-1-2`). The "no rival in this labyrinth" modal state is unit-tested only (no capture: the rival could not be moved to another labyrinth through the admin API in time).
