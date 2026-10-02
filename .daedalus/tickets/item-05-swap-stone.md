---
title: Add Swap Stone
status: doing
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
- [ ] Applied swap moves both teams, resets both progress, sets both `previousRoom` (test)
- [ ] Anchor blocks before Shield; both consume only the blocking item; Mirror untouched (tests)
- [ ] Rejected with item kept: own team, other labyrinth, ineligible room on either side, finished team (tests)
- [ ] Concurrent swap vs. target's own move: no lost update, outcome consistent (test with two parallel transactions)
- [ ] Picker + both teams' feed verified with daedalus-browse screenshots (desktop + 390 px phone)
- [ ] Both teams nudged over WS; reload shows the swapped positions

**Test scenarios:**
- Given team A mid-task and team B in a completed room, when A swaps with B, then A arrives in B's room (done only if A itself completed or bypassed it) and B lands in A's incomplete room with 0 progress.
- Given B holds Portal Anchor and Shield, then only the Anchor is consumed and nothing moves.
- Given B holds only a Mirror Charm, then the swap applies and the charm stays.
- Given B is in the teleport room, then rejected before consume.
- Given A and B swap each other at the same instant, then one transaction wins, the other re-validates and still applies on the new positions or rejects.
