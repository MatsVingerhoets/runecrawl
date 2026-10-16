---
title: Add the Smith's Anvil room
status: done
created: 2026-10-01
updated: 2026-10-16
---

**DONE 2026-10-16 (owner: "the smiths anvil is good").** The engine follows the confirmed rules. The UI is the owner's option A: the picker sits inside the modal.
- **UI:** `client/src/game/AnvilForge.tsx` sits inside `SpecialRoomModal`. It shows two "on the anvil" slots above the team's forgeable items (hotbar slot art, 48-px icons, a count). A click lays an item on the anvil; a click on the anvil takes it back. Once one item is down, items of other rarities grey out.
  - The ask line reads "Pick two items of the same rarity." → "Forge them into a random <next> item?", or "You have no two items of the same rarity to forge."
  - **Forge** → the plain confirm "Are you sure? There is no going back." → the forged item **pops up as a reward** (owner 2026-10-16): "The smith forged this for you. Take it?", **Take it only**: no Later, no Escape or outside-click close (owner). It is logged on taking, with no Lucky Coin reroll.
  - **Dupe skew (owner):** items the team already has weigh `anvil.ownedWeight` (0.25) in the roll. Items in the Sealed Pouch can NOT be forged (owner 2026-10-16, correcting an earlier misunderstanding): only loose units count.
  - Afterwards the modal says "Your team has used this anvil." `RoomView.anvil.usesLeft` drives that, and the modal text now says "runes" instead of "keys".
  - Preview: `/preview?scene=walk&room=sewers-4-5&items=shield:2,lucky-coin:2` (`&items=` fills the inventory; `__walk.open()` reopens the modal).
- `shared/src/game/anvil.ts`: `forgeAtAnvil`, `forgeable`, `anvilUsesLeft`. Two units of one rarity in (two of the same id are allowed), and one `general` item of exactly the next rarity out, straight into the inventory. Legendary items, runes and progression (bone) items are refused. `anvil.usesPerTeam` (1) per anvil is counted in `specialUses`, and any refusal spends nothing.
- Sealed (pouched) units are refused (`looseUnits`); the picker lists only loose units.
- `server/src/game/rooms/anvil.ts`: the room action `forge { items: [a, b] }` logs a `reward_log` row (source `anvil`, `offered` = the two items given). Detail `{ gave, item, rarity }`. History label "Smith's Anvil".
- Tests: `shared/src/game/anvil.test.ts` (rarity property over seeds, every refusal, uses, pouch) and `server/src/game/rooms/anvil.test.ts` (end to end, log row, two presses at once → one forge).

**Goal:** In a Smith's Anvil room a team sacrifices 2 items of the same rarity for 1 random item of the next rarity.

**Description:** Owner brief 2026-10-01 (UI, inventory validation, sacrifice flow, reward generation, usage limits, persistence, testing). `docs/DUNGEON-SYSTEMS.md` §7 anvil row. It differs from the Joker's Room: the Anvil costs two items and raises the rarity by one step; the Joker swaps one item for the same rarity.

**Functional requirements:**
- Panel (`room-types-03`): pick 2 owned item units of the same rarity; preview "→ 1 random <next rarity> item"; confirm.
- Validation: both units owned and not pouched (take out first), same rarity, rarity not `legendary`, no keys / progression items (`ItemDef` flag, e.g. `key:*`), uses left; two units of the same id are allowed.
- Reward: `roll('general', rules, rng, { rarity: next })` from `reward-01`, granted directly (no pool choice); Greedy Hands does not apply (`rules.anvil.greedyApplies` dev false).
- Usage: `rules.anvil.usesPerTeam` (dev 1) per anvil room, counted in `TeamState.specialUses[room]`.
- Transactional: sacrifice, roll and grant in one `withTeamStates` call; any rejection spends nothing.
- Logged in `reward_log` (source `anvil`, sacrificed ids, result).

**Technical notes:**
- `server/src/game/rooms/anvil.ts` handler behind `POST /api/game/room-action` (`room-types-03`), inside `withTeamStates` (`sys-03`).
- Rarity order and `next()` helper in `shared/src/game/items.ts` (`sys-02`); `progression` / `sacrificable` flag on `ItemDef`.
- RNG seeded per action (`event.seed`, action id) per §9.
- Item picker from `sys-13-pickers`, filtered client-side for convenience; the server re-validates.

**Dependencies:** Blocked by: `room-types-03-special-room-panel`, `reward-01-generator`, `sys-03-state-transactions`

Acceptance criteria:
- [ ] Unit tests: mixed rarity, legendary, key, pouched, not owned, no uses left are each rejected with a reason and nothing spent
- [ ] Two commons → one uncommon; the result's rarity is always next (property test over seeds)
- [ ] Second use in the same anvil rejected with `usesPerTeam` 1; allowed with an override of 2
- [ ] State survives reload; `reward_log` row written
- [ ] Panel with picker + confirm; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given 2× Shield (common), when sacrificed, then both are gone and 1 uncommon is in the inventory.
- Given a Thief's Hand steals one of the chosen items between pick and confirm, then the server rejects and nothing is spent.
- Given two members confirm at once, then only one sacrifice happens.
- Given two anvils in one labyrinth, then each has its own use count.
