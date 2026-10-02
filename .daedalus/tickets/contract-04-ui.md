---
title: Show Blood Contracts in the UI
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** Casters can pick a target and one of three task cards, and contracted teams clearly see their locked task, the contract progress and who cast it.

**Description:** Owner brief 2026-10-01: target selection, 3 offered tasks, locked task with preserved progress, unlock afterwards; Shield/Mirror outcomes. Spec §3 row 30, §4 information rules (`hostile.revealAttacker`), §10 feed. Outcome feedback talks from the hero's speech bubble (owner 2026-10-01, `Speech` in `client/src/game/hotbarUse.ts`); the casting flow itself (cards, team pick, confirm) is steps of the item modal, never the bubble (owner 2026-10-02).

**Functional requirements:**
- Caster flow from the hotbar: tap coin → item modal (Use item) → offer requested (`contract-02`) → 3 task cards as a modal step (title, activity icon/name, band) → team picker step (`sys-13`, uncontracted teams only; contracted ones greyed with reason) → the modal's confirm visit naming task + team → result. Cancel at any step keeps the coin; reopening shows the same 3 cards.
- Target view: current task card shows a lock icon, the kept progress (e.g. "1/2 — locked"), and a contract card with its progress bar and "cast by <team>" (when revealAttacker).
- Outcome messages: caster sees applied / blocked by Shield / reflected (and then the caster's own locked view); target sees blocked/reflected lines in the feed (`sys-11`).
- Board: a contract badge on the contracted team's token, visible to every team that can see that token (`sys-07`).
- Unlock moment: contract card disappears with a feed line; the task lock opens (visual hook `sys-15`).

**Technical notes:**
- Steps inside `ItemModal.tsx` (a `ContractCard` piece for the task cards); state from `TeamView.state.contractOffer` / `contract`; badge flag on `TeamToken` (`shared/src/game/view.ts`, e.g. `contracted: true` — no task details to other teams).
- `hotbarAction` gains a `blood-contract` case returning an `open-contract` action.
- `PixiBoard.tsx` draws the badge; `TextBoard.tsx` shows a text marker.

**Dependencies:** Blocked by: `contract-02-cast`, `contract-03-tracking-and-unlock`, `sys-13-pickers`, `sys-11-event-feed`

Acceptance criteria:
- [ ] Caster flow works end-to-end; cancel keeps the coin; reload shows the same cards
- [ ] Target sees locked task + kept progress + contract bar + caster name
- [ ] Blocked / reflected / fulfilled messages appear for the right teams only
- [ ] Token badge visible on the board; no contract details leak to third teams (view test)
- [ ] Verified with daedalus-browse screenshots (desktop + 390 px phone) and a clean `daedalus-browse console`

**Test scenarios:**
- Given the caster reloads on the task-cards step, then the same three cards show.
- Given every other team is already contracted, then the coin says why and the flow does not start.
- Given a Mirror reflects the cast, then the caster's own task card turns locked within one WS nudge.
- Given a 390 px phone, then the three cards stack and the confirm button stays reachable.
- Given the contract is fulfilled while the target's tab is in the background, then on focus the lock is gone and the feed explains it.
