---
title: Resolve hostile items through Portal Anchor, Mirror Charm and Shield
status: doing
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** Every hostile effect goes through one resolution chain that applies Portal Anchor, Mirror Charm and Shield in the configured order, never reflects twice, and logs the outcome.

**Description:** Owner brief 2026-10-01: Shield blocks, Mirror Charm reflects, Portal Anchor stops forced relocation. `docs/DUNGEON-SYSTEMS.md` §4 defines the chain and who learns what; §12 Q6 settles Mirror vs Shield order.

**Functional requirements:**
- `resolveHostile({ effect, kind, user, target, rules })` used by every hostile handler (`curse-of-burden`, `thiefs-hand`, `swap-stone`, `blood-contract`) and by the bait trap when it fires.
- Order from `rules.hostile.order` (dev default `['portal-anchor', 'mirror-charm', 'shield']`), each one only where it applies:
  - `portal-anchor`: relocation effects only (`swap-stone`, future forced teleports) → blocked, anchor consumed.
  - `mirror-charm`: team-targeted items only; not the bait trap, not `swap-stone` → effect applied to the user's team, charm consumed.
  - `shield`: any hostile effect → blocked, shield consumed.
- A reflected effect resolves on the user's team with `portal-anchor`/`shield` only: never reflected twice.
- Protective items are consumed from `inventory`; a pouched protective unit still protects (pouch only stops theft).
- Outcome `applied | blocked:shield | blocked:portal-anchor | reflected | no-effect` written to `item_events`.
- Information: target learns item + outcome, and the user's team if `rules.hostile.revealAttacker` (dev default true); third teams learn nothing; protections are invisible before they trigger.

**Technical notes:**
- New `server/src/game/items/hostile.ts` (pure core in `shared/src/game/hostile.ts` so the matrix is a unit test without a DB).
- Called from the `sys-04` pipeline inside `withTeamStates`; both teams are already locked (user + target).
- Until the real items land, tests use a stub hostile item registered only in tests (one relocation stub, one team-targeted stub, one room-trap stub).
- Payload for the feed (`sys-11`) built from the `item_events` row; `revealAttacker` applied when building the target's view, not when logging.

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`

Acceptance criteria:
- [ ] `hostile.test.ts` matrix: every combination of {anchor, mirror, shield} held by the target × {relocation, team-targeted, room-trap} gives the outcome in §4
- [ ] Reflection test: target has Mirror, user has Mirror too → applied (or blocked by the user's Shield), never back to the target
- [ ] Changing `rules.hostile.order` to `['shield', 'mirror-charm', 'portal-anchor']` changes the outcome as expected (test)
- [ ] Exactly one protective unit is consumed per resolution and one `item_events` row is written
- [ ] Target view shows the attacker only when `revealAttacker` is true; a third team's view shows nothing (test)

**Test scenarios:**
- Given the target holds Shield + Mirror and the default order, when a Curse of Burden hits, then the Mirror reflects it and the Shield stays.
- Given the target holds only Portal Anchor, when a Curse of Burden hits, then it is applied (anchor only stops relocation) and the anchor stays.
- Given a Swap Stone on a target with Mirror + Shield, then the Mirror is skipped and the Shield blocks it.
- Given a reflected Curse and the user holds a Shield, then the user's Shield blocks it and the outcome logs `reflected` + `blocked:shield` details.
- Given two hostile items hit the same target at the same moment with one Shield, then exactly one is blocked (row locks from `sys-03`).
