---
title: Add the Blood Altar room
status: todo
created: 2026-10-01
updated: 2026-10-01
---

**Goal:** At a Blood Altar a team destroys an item for a direct non-item effect chosen by the item's rarity from a configurable offering table.

**Description:** Owner brief 2026-10-01: destroy items for direct non-item effects (Common → reveal local room connections — owner 2026-10-01: changed to **reveal the task of every room next to the altar**; Uncommon → improve next Monster Room reward; Rare → reduce next Boss requirement). `docs/DUNGEON-SYSTEMS.md` §7 altar row. It differs from the Anvil and Joker: the item is destroyed and never turns into another item.

**Functional requirements:**
- Panel: pick 1 owned, unpouched, non-key item; the panel shows the effect its rarity buys (from `rules.altar.offerings`); confirm.
- `rules.altar.offerings` (dev): `common → { effect: 'reveal-neighbour-tasks', radius: 1 }`, `uncommon → { effect: 'better-next-monster-reward', minRarity: 'uncommon' }`, `rare → { effect: 'next-boss-delta', delta: -1, min: 1 }`; `legendary` dev: not accepted (configurable).
- Effects: reveal-neighbour-tasks writes `intel[room].content` (kind + task) for the altar's neighbour rooms (radius), never exits-only (that is Cartographer's Ink); better reward adds a `rewardModifiers` entry for the next completed Monster Room; boss delta adds a `taskModifiers` `next-boss` entry (task never below 1).
- Rarity without an entry → rejected before spending.
- Usage: `rules.altar.usesPerTeam` (dev 1) via `specialUses[room]`; logged in `item_events` (source altar).

**Technical notes:**
- `server/src/game/rooms/altar.ts` behind `POST /api/game/room-action`, inside `withTeamStates`.
- Intel shape from `sys-06-team-intel`; task modifiers from `sys-08-task-modifiers`; reward modifier consumed by the monster completion path in `reward-02-pending-rewards`.
- Effects as a handler map keyed by `effect` (data-driven, no rarity `if` chain).

**Dependencies:** Blocked by: `room-types-03-special-room-panel`, `sys-08-task-modifiers`, `sys-06-team-intel`, `reward-02-pending-rewards`

Acceptance criteria:
- [ ] Each dev effect applies and the item is gone; no item is ever granted
- [ ] Unmapped rarity, key, pouched or no uses left → rejected, nothing spent
- [ ] Boss −1 stacks with Cursed Shrine +1 and never goes below 1 (engine test)
- [ ] Better-reward modifier is consumed by the next completed Monster Room only, not by bypassed rooms
- [ ] Panel with rarity → effect preview; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given a common offered, then the neighbour rooms' exits appear for this team only.
- Given an uncommon offered, when the team completes a Monster Room, then the offer has ≥ uncommon items and the modifier is gone.
- Given an override mapping `legendary → next-boss-delta -2`, then a legendary offering works.
- Given a reload after an offering, then the revealed exits and modifiers remain.

2026-10-01 owner: common offering = reveal the task of every room next to the altar (not the connections, which duplicated Cartographer's Ink).
