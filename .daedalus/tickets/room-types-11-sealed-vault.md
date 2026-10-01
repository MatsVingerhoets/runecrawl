---
title: Add the Sealed Vault room
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** A Sealed Vault is a locked dead end that pays guaranteed premium loot, once per team, to whoever opens its door.

**Description:** Owner brief 2026-10-01: entry by Key / Lockpick Set / Skeleton Key; guaranteed premium loot, data-driven. `docs/DUNGEON-SYSTEMS.md` §7 vault row. It differs from a chest: the reward category is known in advance, entry costs an opener, there is no race (each team loots its own copy) and it is never a mimic.

**Functional requirements:**
- Vault door accepts any metal key, a Lockpick Set (`lockpick.successChance`, consumed either way) or a Skeleton Key (`item-01-gate-openers`); opened per team.
- Before entry, an adjacent known vault shows its reward preview (from `rules.vault.reward`).
- On entry: one pending reward per team per vault, from `rules.vault.reward`, either `{ mode: 'guaranteed', items: [{ minRarity: 'rare' }], rolls: 1 }` (dev default: 1 guaranteed rare + 1 `general` roll) or `{ mode: 'choose', options: n, pick: k, minRarity }` (choose k of n).
- Once per team (`TeamState.specialUses[room]`); re-entering pays nothing.
- No task; leaving is always allowed (the door stays open for the team).

**Technical notes:**
- Door: `Edge.door.key` gets a value that means "any key" (e.g. `'key:any'`) or `Edge.door.vault: true`; `useKey` in `shared/src/game/engine.ts` and the `item-01` handlers accept any `key:*`.
- `server/src/game/rooms/vault.ts`: reward on `arrive` (or panel "Open vault" action) inside `withTeamStates`; `reward-02` handles `choose` offers.
- `rules.vault.reward` validated in `sys-01` (`k ≤ n`, rarities valid).
- Generator placement is in `room-types-02`; validator exemption for door-only dead ends there too.

**Dependencies:** Blocked by: `item-01-gate-openers`, `reward-02-pending-rewards`, `room-types-03-special-room-panel`

Acceptance criteria:
- [ ] Any metal key, lockpick success and skeleton key open the vault door; lockpick failure consumes the pick and keeps the door shut
- [ ] Guaranteed mode pays ≥ 1 rare + 1 roll; choose mode offers n and accepts exactly k
- [ ] Two teams each get their own vault reward; second entry by a team pays nothing
- [ ] Vault door + reward preview panel; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given team A opened and looted the vault, when team B opens it with its own key, then B also gets a full reward.
- Given a team with no opener, then the door shows locked and the panel says which items open it.
- Given a choose-2-of-4 offer and a reload before choosing, then the same 4 options are shown.
- Given Greedy Hands armed, then it applies per `reward-02` rules for vault offers.
