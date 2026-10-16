---
title: Add the Joker's Room
status: done
created: 2026-10-01
updated: 2026-10-16
---

**DONE 2026-10-16 (owner: "the swap looks good"; icon: "looks good!").** Owner answers: items in the Sealed Pouch cannot be swapped (nor forged at the Anvil), the new item pops up like a reward, and the roll leans toward items the team lacks (`joker.ownedWeight` 0.25).
- Engine `shared/src/game/joker.ts` (`swapAtJoker`, `swappable`, `jokerUsesLeft`); room action `joker swap { item }` (`server/src/game/rooms/joker.ts`); `RoomView.joker.usesLeft`.
- The offer has source `joker`, one item, no roll spec (no Lucky Coin reroll, no Greedy Hands), and is logged in `reward_log` when taken.
- UI `client/src/game/JokerSwap.tsx`: the Anvil's look with one slot, Swap → the plain confirm → the reward pop-up "The joker swapped this for you. Take it?".
- Tests: `shared/src/game/joker.test.ts`, `server/src/game/rooms/joker.test.ts`, `client/src/game/JokerSwap.test.ts`. Desktop only (owner: no phone work).
- Try it: https://runecrawl-dev.matsv.me/preview?scene=walk&room=sewers-5-3&items=shield:2,smoke-bomb:1,lucky-coin:1,cloak:1,swap-stone:1

**Goal:** In the Joker's Room a team swaps one owned item for a different random item of exactly the same rarity.

**Description:** Owner brief 2026-10-01: sacrifice one item → one different random item of exactly the same rarity; the sacrificed item can't come back. `docs/DUNGEON-SYSTEMS.md` §7 joker row. It differs from Lucky Coin (rerolls a pending reward offer, not an owned item) and from the Anvil (one item, rarity kept).

**Functional requirements:**
- Panel (`room-types-03`): pick 1 owned, unpouched unit; preview "→ 1 random other <rarity> item"; confirm.
- Validation: owned, not pouched, not a key / progression item, uses left.
- Reward: `roll('general', rules, rng, { rarity: same, excludeIds: [sacrificedId] })`; if no other item of that rarity exists in `general`, the action is rejected before spending (no fallback to another rarity).
- Usage: `rules.joker.usesPerTeam` (dev 1) via `TeamState.specialUses[room]`.
- Granted directly; logged in `reward_log` (source `joker`).
- Transactional in one `withTeamStates` call.

**Technical notes:**
- `server/src/game/rooms/joker.ts` behind `POST /api/game/room-action`.
- `reward-01` `roll` must honour `excludeIds` and an exact `rarity` without `rarityFallback`; add that option there if missing.
- Shares validation helpers with `room-types-08` (`sacrificable(item, state)`), but no code path from Joker to Anvil.

**Dependencies:** Blocked by: `room-types-03-special-room-panel`, `reward-01-generator`

Acceptance criteria:
- [ ] Property test over seeds: result id ≠ sacrificed id, rarity equal
- [ ] Key, pouched, not owned, no uses left rejected with nothing spent
- [ ] Single-item rarity in `general` (via override) → rejected before spending
- [ ] Panel with picker + confirm; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given a Swap Stone (legendary), when swapped, then a different legendary arrives and the Swap Stone is gone.
- Given the team owns 2× Shield and swaps one, then 1 Shield remains plus the new item.
- Given a reload after the swap, then the use count shows 0 left.
- Given two teams in the same Joker room, then each has its own use.
