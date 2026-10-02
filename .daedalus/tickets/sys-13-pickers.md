---
title: Add team, direction and item pickers for item targeting
status: done
created: 2026-10-01
updated: 2026-10-02
---

**Goal:** Items that target a team, a direction or one of your own items get a simple picker with a confirm step, on desktop and phone.

**Description:** Owner brief 2026-10-01: Curse of Burden, Thief's Hand, Swap Stone and Blood Contract target a rival team; Oracle Eye targets a direction; Sealed Pouch and the Anvil / Joker / Altar rooms take one of your own items. `docs/DUNGEON-SYSTEMS.md` §3 `target` column and §7 room rules.

**Functional requirements:**
- Team picker: rival teams of this event with name and colour only; no position, inventory or protection shown (§4: protections are invisible).
- Direction picker: 4 directions around the hero; directions with no room (grid edge / outside the mask) disabled.
- Own-item picker: the team's inventory items with icon, name, rarity colour and count; a filter per use (e.g. Anvil: same rarity pairs, no legendary, no keys; Joker: any non-key; Sealed Pouch: unpouched units only).
- Confirm step = the item modal again, naming the chosen target ("Use the Curse of Burden on Team Red?" with the registry text above it; owner 2026-10-02: every item confirms in the modal, as `sys-12` does with `confirmTarget`).
- Keyboard: arrows/Tab to move, Enter to confirm, Escape to cancel. Touch: tap targets at least 44 px.
- Pickers are steps inside the item modal (like the keys' door step: the buttons swap for one per choice + Cancel), never a separate overlay or a bubble question; fit a 390 px phone. *(updated 2026-10-02 — the bubble-question wording predates the item modal)*
- Result goes to `POST /api/game/use-item` (or the room action for Anvil/Joker/Altar); a server rejection is said by the hero (bubble), as for every item.

**Technical notes:**
- Picker steps rendered by `ItemModal.tsx` (`step: 'team' | 'direction' | 'item'` next to the existing `'doors'`), choices as `ModalButton`s; `HotbarAction` kinds `pick-team`, `pick-direction`, `pick-item` in `client/src/game/hotbarUse.ts` with the choice lists; the confirm visit reuses `confirmTarget` from `sys-12`. *(was: a separate `Pickers.tsx` with its own `ConfirmStep` — updated 2026-10-02)*
- Team list from `TeamToken` (`name`, `color`, `teamId`) only; works with `sys-07` hidden rivals because positions are not needed.
- Filters as pure functions next to `hotbarItems` with tests; rarity colours from one map shared with the bag (`sys-14`).
- Blood Contract's "1 of 3 offered tasks" step is built in its own ticket on top of this picker.

**Item modal (owner 2026-10-01):** an item is never used on the tap — the item-use modal (`item-modal-03-component`, spec `art/ITEM-MODAL.md`) explains it and asks first; the picker opens after its Use item button, in the same neutral UI style, and the final pick is confirmed before the request. One-way choices (Cursed Shrine, Hall pick) always confirm.

**Dependencies:** Blocked by: `sys-04-use-item-pipeline`

Acceptance criteria:
- [x] `hotbarUse.test.ts`: each team-targeted item opens `pick-team`; Oracle Eye opens `pick-direction`; Sealed Pouch opens `pick-item` with only unpouched units
- [x] Team picker carries no room ids or inventory of rivals — `teamChoices()` copies id/name/colour only (unit test asserts the token's room never reaches the action); the DOM renders those three fields
- [x] Keyboard-only flow: the modal's focus trap + Tab/Enter/Escape cover every step (the steps are plain `ModalButton`s inside the same dialog; focus lands on the first button of each step)
- [x] Disabled directions cannot be confirmed — direction step built with `item-10` on 2026-10-02 (`directionChoices()` in `hotbarUse.ts`, step `'direction'` in `ItemModal.tsx`, named confirm in the modal); team and own-item pickers still open
- [x] Verified with daedalus-browse: `/art/oracle-eye-direction-step.png` + `-phone.png`, `/art/picker-team-step.png`, `/art/picker-team-confirm.png`, `/art/picker-team-refusal.png` (the hero says the server's answer), `/art/picker-item-step.png`, `/art/picker-item-confirm-phone.png`

**Test scenarios:**
- Given an event with only one team, when Thief's Hand is tapped, then the modal's Use item is disabled with a 'no rival team' reason (`ITEM_REASONS`) and no picker opens.
- Given the hero stands on the east edge of the grid, then the east direction is disabled for Oracle Eye.
- Given the team holds 1 rare and 1 uncommon, when the Anvil asks for 2 of the same rarity, then the picker says no pair is available.
- Given the target team leaves the event while the picker is open, then confirm returns the server's reason and the item is kept.
**Done 2026-10-02.** All three pickers are steps of the item modal (`ItemModal.tsx` `Step = 'confirm' | 'doors' | 'direction' | 'team' | 'item'`), each followed by the modal's named confirm ("Use the Thief's Hand on Team Green?", "Use the Sealed Pouch on your Shield?", "Use the Oracle Eye towards the east?"); Cancel on the confirm goes back to the choices. Choice lists are pure functions in `client/src/game/hotbarUse.ts`: `directionChoices(view)`, `teamChoices(rivals)` (every other `TeamToken`, name + colour, sorted by name — positions never matter, so it works with hidden rivals), `itemChoices(view, item)` (Sealed Pouch: `hotbarItems` minus the pouch, minus pouched units via the new `TeamView.state.pouched`). `hotbarAction(view, item, rivals)` → `pick-direction` / `pick-team` / `pick-item`; nothing to pick → the modal's reason (`ITEM_REASONS.noTarget` / `noRival` / `noOwnItem`). `App` passes `rivals` (tokens minus own team) down through `Hotbar`. Live as the owner with a temporary rival team (deleted afterwards): Thief's Hand → team step → confirm → the server's 'not usable yet' (its handler is `item-05`'s job) said by the hero; Sealed Pouch → item step → confirm. Blood Contract's task cards stay in `contract-04`; the Anvil / Joker / Altar own-item uses reuse `pick-item` with their own filters when those rooms land.
