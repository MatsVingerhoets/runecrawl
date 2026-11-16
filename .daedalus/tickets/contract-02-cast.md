---
title: Cast a Blood Contract on another team
status: done
created: 2026-10-01
updated: 2026-11-16
---

**Goal:** A team holding a Blood Contract gets a persisted offer of 3 tasks, picks one and a target team, and the contract locks that team's current dungeon task.

**Description:** Owner brief 2026-10-01: choose another team, pick 1 of 3 random sabotage tasks, the target's current dungeon task becomes LOCKED with progress preserved; only one active per team; Shield blocks; Mirror reflects to the user. The 3 offered tasks are rolled server-side and persisted so refreshing cannot reroll. Spec §3 row 30, §4, §5 `contract`.

**Functional requirements:**
- Step 1 `offer`: holding ≥ 1 `blood-contract`, the team requests an offer; if `TeamState.contractOffer` exists it is returned unchanged, else 3 tasks are drawn (`contract-01`, seeded by event seed + team + offer counter) and persisted. Item not consumed.
- Step 2 `cast`: `{ taskId ∈ offer, target team }`. Validate before consume: target is another team of the event, target has no active `contract`, target not `finished`, task in the persisted offer.
- Resolution chain (`sys-05`): consume → Mirror Charm (reflect onto the user, then Anchor/Shield only) → Shield (blocks). A reflected contract onto a user who already has an active contract → `no-effect`.
- Applied: target `contract = { id, task, progress: 0, lockedRoom, by }`; `lockedRoom` = target's current room if its task is incomplete, else null (the lock then holds whatever dungeon task comes next, `contract-03`).
- The offer is discarded whenever a coin is consumed (cast, blocked or reflected); if the team no longer holds a coin (stolen, sacrificed) the offer is discarded on the next view build.
- One active contract per target team; a team may cast more only on other uncontracted teams.

**Technical notes:**
- Registry entry `blood-contract` (rare, sabotage, `target: 'team+contract-task'`, hostile); handler `server/src/game/items/blood-contract.ts` with actions `offer` / `cast` through the `sys-04` endpoint.
- New `TeamState.contractOffer: { tasks: ContractTask['id'][], rolledAt } | null` (not in spec §5 yet — add it) and `contract`, defaulted in `normalizeState`.
- `withTeamStates(db, [user, target])`; `item_events` `applied | blocked:shield | reflected | no-effect` with task id; feed both teams; visual hook `sys-15`.

**Dependencies:** Blocked by: `contract-01-task-pool`, `sys-05-hostile-resolution`

Acceptance criteria:
- [x] Offer persisted; repeated requests/refreshes return the identical 3 tasks (test)
- [x] Cast validates target, existing contract and task-in-offer before consuming (tests)
- [x] Shield blocks, Mirror reflects; reflected onto a contracted user → no-effect (tests)
- [x] Applied contract stored on the target with `lockedRoom` and `by`; offer cleared (test)
- [x] Two teams casting on the same target at once: exactly one applies, the other is rejected and keeps its coin (concurrency test)
- [x] Reconnect mid-flow shows the same offer; WS nudge to both teams

**Test scenarios:**
- Given an offer exists and the client reloads, then the same 3 tasks come back and no new RNG draw is logged.
- Given the user's coin is stolen while the offer is open, then cast is rejected and the offer is gone.
- Given the target is in a chest room, then the contract applies with `lockedRoom` null.
- Given the user holds 2 coins, then after casting the next offer is a fresh draw.
- Given the target already has a contract from a third team, then rejected "already under contract", coin kept.

2026-11-16 — built.
- Shared (`shared/src/game/contracts.ts`): `ensureContractOffer`, `liveContractOffer`, `contractRefusal`, `applyContract`; `TeamState.contractOffer` (`{ tasks, rolledAt, coins }`) and `contractOffers` (seed counter); `ContractState.taskId`.
- Server: `POST /api/game/contract-offer` (`contractOffer` in `server/src/game/useItem.ts`), handler `server/src/game/items/blood-contract.ts` through the normal use-item pipeline (`target: { team, task }`), so Shield / Mirror / locking / logging are the pipeline's.
- **Offer lifetime:** the offer remembers how many coins the team held when it was rolled; fewer coins now = void (covers cast, blocked, reflected, stolen, sacrificed without a hook in each of those paths). Gaining a coin keeps the offer.
- View: `state.contractOffer` (cards: id, title, minutes) and `state.contract` (title, have / need, lockedRoom, `by` only with `hostile.revealAttacker`).
- Tests: `server/src/game/items/blood-contract.test.ts` (10: offer stable on refresh, no coin, applied, finished room, refusals keep the coin, two casters at once, Shield, Mirror, reflected onto a bound caster, caster name hidden).
- The last criterion (reconnect shows the same offer; WS nudge to both teams) is covered server-side (the offer is in the view; use-item broadcasts to both teams); the client reconnect is part of `contract-04`.

