---
title: Add the Blood Altar room
status: done
created: 2026-10-01
updated: 2026-10-17
---

**BUILT 2026-10-16, waiting for the owner's verdict.** Owner answers: legendary items are NOT offerable; the uncommon blessing is the shrine's bonus for now (one extra item ≥ rare, +10 % legendary on the next Monster Room).
- `shared/src/game/altar.ts` (`offerAtAltar`, `offerable`, `altarUsesLeft`, effects as a handler map keyed by `effect`); room action `altar offer { item }`; `RoomView.altar = { usesLeft, offerings }`.
- UI: the Joker's one slot (`OneSlot` in `JokerSwap.tsx`, `AltarOffer.tsx`); the panel lists what each rarity buys; the question names the picked item's blessing; Offer → plain confirm → the hero's line.
- Common: the neighbour rooms get `intel.content`. Those rooms' tasks were already in the team's view (fog rule: next to a visited room) but the board never shows a scouted task, so the hero NAMES them by direction ("The altar shows us: east, Ghouls: 4 Bones; west, …"). Owner picked option 1 (2026-10-16): hovering a scouted, unentered room shows its task on the task plaque (`scoutedPlaque`, `PixiBoard onHover`) — counts only, no progress; also works for Clairvoyance / Oracle Eye.
- Uncommon: a `next-monster` reward modifier; its `minRarity` now floors only the extra rolls (`RewardRollSpec.extraMinRarity`), the room's own item is not lifted — same as the shrine at the boss.
- Rare: a `next-boss` −1 task modifier, never below one; stacks with the shrine's +1.
- Not logged in `item_events` (nothing in the feed reads altar rows yet).
- Tests: `shared/src/game/altar.test.ts`, `server/src/game/rooms/altar.test.ts`, `client/src/game/JokerSwap.test.ts`. Desktop only.
- Try it: https://runecrawl-dev.matsv.me/preview?scene=walk&room=sewers-0-4&items=shield:1,lucky-coin:1,cloak:1,swap-stone:1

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
- [x] Each dev effect applies and the item is gone; no item is ever granted
- [x] Unmapped rarity, key, pouched or no uses left → rejected, nothing spent
- [x] Boss −1 stacks with Cursed Shrine +1 and never goes below 1 (engine test)
- [x] Better-reward modifier is consumed by the next completed Monster Room only, not by bypassed rooms
- [x] Panel with rarity → effect preview; verified with daedalus-browse screenshots (desktop + 390 px phone)

**Test scenarios:**
- Given a common offered, then the neighbour rooms' exits appear for this team only.
- Given an uncommon offered, when the team completes a Monster Room, then the offer has ≥ uncommon items and the modifier is gone.
- Given an override mapping `legendary → next-boss-delta -2`, then a legendary offering works.
- Given a reload after an offering, then the revealed exits and modifiers remain.

2026-10-01 owner: common offering = reveal the task of every room next to the altar (not the connections, which duplicated Cartographer's Ink).
- 2026-10-16: the task card stays (owner: "thats better"); modal icon `ui_room_altar_01` RD take 1 installed ($0.18) in place of the title — owner: "i like it alot" (icon approved).
- 2026-10-17: owner: "yes blood altar is finished" → done.
