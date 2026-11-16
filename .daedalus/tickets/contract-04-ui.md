---
title: Show Blood Contracts in the UI
status: done
created: 2026-10-01
updated: 2026-11-16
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
- [x] Caster flow works end-to-end; cancel keeps the coin; reload shows the same cards
- [x] Target sees locked task + kept progress + contract bar + caster name
- [x] Blocked / reflected / fulfilled messages appear for the right teams only
- [x] Contract mark visible to every team (in the team legend, see notes); no contract details leak to third teams (`TeamToken.contracted` is a bare flag)
- [x] Verified with screenshots (desktop: 1280 and 1920×950) and a clean `daedalus-browse console`

**Test scenarios:**
- Given the caster reloads on the task-cards step, then the same three cards show.
- Given every other team is already contracted, then the coin says why and the flow does not start.
- Given a Mirror reflects the cast, then the caster's own task card turns locked within one WS nudge.
- Given the contract is fulfilled while the target's tab is in the background, then on focus the lock is gone and the feed explains it.

**Notes (2026-11-16, done):**
- Caster: item modal → "Pick a task" (calls `POST /api/game/contract-offer`, cards from `view.state.contractOffer`: title + "about 2 hours for a team of four") → team step (bound / finished teams greyed, Back returns to the tasks) → confirm naming team + task → `use-item` with `{ team, task }`. Cancel anywhere keeps the coin; the offer is saved server-side, so the same three return.
- Target: the task card becomes "Blood Contract" — the contract task with `have/need`, "<room task> is frozen, its progress is kept", "Cast by <team>" (only with `hostile.revealAttacker`). The active-effects card already listed the contract with its bar.
- Hero lines: signed / bound no one / Shield / Mirror (reflected onto us, or reflected and bound no one). Feed lines came with contract-02/03.
- **Deviation from the ticket, to confirm with the owner:** the mark for a contracted team is the Blood Contract icon next to its name in the team legend (plus a tooltip row), NOT a new badge on the board token — owner rule "mark existing elements, not tags" / no new badges in rooms. No lock icon on the room: the card says it. `TextBoard.tsx` (admin dev aid) got no marker.
- Previews: `/preview?scene=item-modal&item=blood-contract` (sample offer, Team Green already bound) and `/preview?scene=layout&contract=1`.
- NOT verified: the flow against a live event with two real teams in the browser (server pipeline is covered by `server/src/game/items/blood-contract.test.ts`, the client rules by `itemModal.test.ts` / `hud.test.ts` / `hotbarUse.test.ts`); Dink boss names vs live KILL_COUNT messages.
- One pool title shortened to fit the task button: "Complete 38 Corrupted Gauntlets".
- 2026-11-16 owner: legend mark approved; "show the previous task still but have like chains and a lock on it" → the card keeps the room task under the contract, dimmed between two chains with a padlock (`Plaque.frozen`, `scripts/contract-chain.mjs`). Awaiting his verdict on the look.
- 2026-11-16 owner: "chains from corner to corner with the padlock in the center and the box grayed out" → rebuilt that way (`ChainCross`, `chainColumns`). Awaiting his verdict.
- 2026-11-16 owner: "a second card for this is better and lock the whole task card … the blood contract border the same but red" → `ContractCard` with the red frame + the whole task card greyed under crossed chains and a padlock. Owner approved: "that is really sick!"
