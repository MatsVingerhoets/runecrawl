# Dungeon systems: items, rewards, room types, Combat Achievements

> Status: **AGREED with the owner 2026-10-01** (answers in §12 and DECISIONS.md). Written from the owner's brief (items list FINAL, rooms, CA system) so that every
> implementation ticket (`sys-*`, `item-*`, `contract-*`, `reward-*`, `boss-reward-*`, `room-types-*`, `ca-*`) shares one
> set of rules. Everything marked *(dev default)* is a starting value in config, not a permanent rule. The open
> questions in §12 go to the owner first (ticket `sys-00-spec-signoff`).

## 1. Terms (brief → code)

| Brief | Code today | Note |
|---|---|---|
| dungeon (7×7 maze) | `Labyrinth` with a `grid` (9×9, 7×10, 12×6 since board-size-15x; `shared/src/game/types.ts`) | Rules must not assume 7×7: scale with the labyrinth's room count |
| Monster Room | `RoomKind 'task'` with a `DropTask` | Stays the dominant kind |
| gate / locked gate | `Edge.door` (`key: 'rune:vault'` / `'rune:bone'`), per-team `openedDoors`; drawn as a **barrier** (`art/ROOM-KIT.md` §Barriers) | Metal keys replaced by rune stones (barrier-03, owner 2026-10-14); the shortcut barriers are gone (2026-10-15) |
| uncleared barrier | client only (`PixiBoard` `clearBarriers`): the purple barrier on every plain corridor next to a room this team has not cleared; passable, dissolves once both rooms are cleared | owner 2026-10-15 |
| Boss Room | `RoomKind 'boss'`, reached only through the `teleport` room | No way back (DECISIONS 2026-09-30) |
| boss teleport/location | the labyrinth's `teleport` room | Boss Locator / Dungeon Compass point at it |
| team position | `TeamState.currentRoom` | Rival tokens only in rooms the viewing team can see (§12 Q1) |
| item inventory | `TeamState.inventory: Record<ItemType, number>` | Item ids are the registry ids below |

Real-time, not turn-based: every effect ends on an **event** (consumed, next task, next chest, next boss, next room
left), never after N turns or minutes.

## 2. Configuration (`EventRules`)

- One typed, validated object `EventRules` in `shared/src/game/rules.ts` with `DEFAULT_RULES` *(dev defaults)*.
- Per event: `events.rules` jsonb holds overrides (deep-merged over the defaults, validated on save and on load).
- The server reads rules via `rulesFor(event)`; pure engine functions take `rules` as an argument (never import globals).
- The client receives only the public subset it needs to render (e.g. Lockpick odds shown in the tooltip).
- Admin panel: read-only JSON view of the effective rules + JSON override editor (validated) for the event.

Boards are built per event from the rules: `getBoard(boardId, rules, seed)` cached per event (today boards are built
once at import with fixed seeds), so per-event overrides of the room distribution / pools take effect.

Config groups and their dev defaults are listed in each section below; the tickets implement them, never hardcode.

## 3. Item registry (FINAL list)

`shared/src/game/items.ts`: one `ItemDef` per item: `id`, `name`, `rarity` (`common | uncommon | rare | legendary`),
`pools` (which reward pools may roll it, §6), `target` (what the player picks), `hostile` (team-targeted against
another team → goes through §4), `activation`, `description` (rulebook/tooltip text), `stealable` (default true unless
Legendary). Effects are handlers keyed by id in the server (`server/src/game/items/<id>.ts`), not `if` chains. Built in `sys-02`:
`hostile` is `'none' | 'team' | 'trap'` and `relocates` marks forced moves (Swap Stone) for the Portal Anchor.
Pipeline built in `sys-04`: `POST /api/game/use-item` → `server/src/game/useItem.ts`; handlers in `server/src/game/items/`; log `item_events`.

`activation`: **use** = used from the hotbar, effect now. **held** = protects automatically while in the inventory,
consumed when it triggers. **arm** = used from the hotbar to arm it; it then leaves the inventory (cannot be stolen)
and waits in `TeamState.armed` for its trigger.

| # | id | Name | Rarity | Pool *(dev default)* | Target | Hostile | Activation | Trigger / consumed |
|---|---|---|---|---|---|---|---|---|
| 1 | `cloak` | Cloak of Invisibility | rare | buff | current room | – | use | now; room becomes **bypassed** (§5); never a boss room (`cloak.allowBoss` false) |
| 2 | `boss-locator` | Boss Locator | legendary | buff | – | – | use | now; reveals the labyrinth's teleport room |
| 3 | `shield` | Shield | common | buff | – | – | held | blocks the next hostile effect (§4) |
| 4 | `mimic-detector` | Mimic Detector | uncommon | buff | a known chest | – | use | now |
| 5 | `clairvoyance` | Clairvoyance | rare | buff | an unrevealed room | – | use | now; kind + task/content + the sides it opens to, not the rooms beyond (owner 2026-11-25) |
| 6 | `random-teleport` | Random Teleport | rare | buff | – | – | use | now |
| 7 | `curse-of-burden` | Curse of Burden | rare | sabotage | a team | yes | use | now → task modifier on the target |
| 8 | `thiefs-hand` | Thief's Hand | rare | sabotage | a team | yes | use | now |
| 9 | `rune:vault` | Vault Rune | common | none (drops) | the adjacent vault barrier | – | use | now; replaced the metal keys `key:<metal>` (barrier-03, 2026-10-14: no locks, so no keys); the Shortcut Rune `rune:shortcut` was removed 2026-10-15 with the shortcut barriers |
| 10 | `smoke-bomb` | Smoke Bomb | common | buff | – | – | use | now |
| 11 | `lucky-coin` | Lucky Coin | uncommon | buff | a pending reward | – | held | spent from the offer's Reroll button (§6); stealable until spent |
| 12 | `recall-stone` | Recall Stone | uncommon | buff | – | – | use | now |
| 13 | `tracking-rune` | Tracking Rune | rare | sabotage | – | – | use | now; snapshot of rival positions |
| 14 | `ancient-compass` | Ancient Compass | legendary | buff | – | – | use | now |
| 15 | `bait-chest` | Bait Chest / Mimic Trap | rare | sabotage | a room this team completed | room trap (§4) | use | trap fires on the first other team entering |
| 16 | `footprints` | Footprints | common | buff | a room | – | use | now |
| 17 | `null-shard` | Null Shard | common | buff | the adjacent vault barrier | – | use | now; `nullShard.successChance` 0.5; consumed on success **and** failure; was the Lockpick Set (`lockpick-set`, barrier-03) |
| 18 | `swap-stone` | Swap Stone | legendary | sabotage (low weight) | a team | yes (relocation) | use | now |
| 19 | `greedy-hands` | Greedy Hands | uncommon | buff | – | – | arm | the next item reward (§6) |
| 20 | `scavenger-bag` | Scavenger Bag | common | buff | – | – | arm | the next completed Monster Room |
| 21 | `mirror-charm` | Mirror Charm | legendary | buff | – | – | held | reflects the next hostile team-targeted item (§4) |
| 22 | `dungeon-compass` | Dungeon Compass | uncommon | buff | – | – | use | now |
| 23 | `mimic-lure` | Mimic Lure | rare | buff | – | – | arm | the team's next normal chest |
| 24 | `cartographers-ink` | Cartographer's Ink | uncommon | buff | an unrevealed room | – | use | now; exits only |
| 25 | ~~`skeleton-key`~~ | ~~Skeleton Key~~ | – | – | – | – | – | **removed 2026-10-10** (owner: a bone key for a special room replaces it, `item-13`); `RETIRED_ITEMS` drops held or sealed ones on load. Row kept so the numbers stay stable |
| 26 | `sealed-pouch` | Sealed Pouch | uncommon | buff | one owned item unit | – | use | protects until that item is used/consumed or taken out (§5) |
| 27 | `portal-anchor` | Portal Anchor | uncommon | buff | – | – | held | blocks the next forced relocation (§4) |
| 28 | `treasure-map` | Treasure Map | rare | buff | – | – | use | now |
| 29 | `oracle-eye` | Oracle Eye | rare | buff | a direction | – | use | now; `oracleEye.rooms` 3 |
| 30 | `blood-contract` | Blood Contract | rare | sabotage | a team + 1 of 3 offered tasks | yes | use | now → locks the target's current task (§5) |

**Validate before consuming:** an item is consumed only after every precondition passes (target exists, is in range,
there is something to reveal …). Rejections give a reason and keep the item. Exception: Thief's Hand on a target with
nothing stealable is still consumed (otherwise it would leak the target's inventory, as in `steal-item`).

Existing strings: `shield` keeps its id. Barrier-03 (2026-10-14) retired `key:bronze|iron|steel` → `rune:shortcut`, `bone-key` → `rune:bone`, `lockpick-set` → `null-shard`; 2026-10-15 retired `rune:shortcut` (and the metal keys) → `null-shard` (`RETIRED_ITEMS`, held and sealed units converted on load; a stored rules override's `lockpick` and `itemWeights['lockpick-set']` are renamed when the rules resolve). `dash`, `skip`, `steal`, `clairvoyance` (3×3) from the earlier
backlog are not in the final list; `skip` ≈ Cloak, `steal` = Thief's Hand, `clairvoyance` is redefined (one room).
`normalizeState` maps old ids on load (§12 Q5).

## 4. Hostile effects: resolution chain

Hostile = team-targeted items (`curse-of-burden`, `thiefs-hand`, `swap-stone`, `blood-contract`) and the room trap
`bait-chest` when it fires. Order, in one database transaction (§9):

1. **Validate** the use (target is another team in this event; item-specific rules, e.g. one Blood Contract per target).
2. **Consume** the user's item.
3. **Resolve on the target**, `rules.hostile.order` *(dev default `['portal-anchor', 'mirror-charm', 'shield']`)*:
   - `portal-anchor`: only for relocation effects (`swap-stone`, future forced teleports) → blocked, anchor consumed.
     Only the **target's** anchor counts (the user chose to move).
   - `mirror-charm`: only for team-targeted items (not the bait trap — Mirror is skipped and **not consumed** there; not `swap-stone`, where a reflection is the same
     swap) → the effect is applied to the user's team instead, charm consumed. A reflected effect then resolves on the
     user's team with `portal-anchor`/`shield` only: **never reflected twice** (no ping-pong).
   - `shield`: any hostile effect → blocked, shield consumed.
4. **Apply** the effect (or nothing if blocked), **log** an `item_events` row with the outcome
   (`applied | blocked:shield | blocked:portal-anchor | reflected | no-effect`), **notify** both teams (§10).

Information: the target learns the item, the outcome and (with `hostile.revealAttacker` *(dev default true)*) the user.
Third teams learn nothing. Shield, Mirror and Anchor are not visible to other teams before they trigger.

*Built (sys-05):* pure core `resolveHostile` / `hostileNotice` in `shared/src/game/hostile.ts`; the use-item pipeline
runs it and hands the handler `use.hostile.victim` (the target, or the user after a reflection). Protections are
spent unpouched units first; a pouched unit still protects.

## 5. State model (per team, `TeamState` jsonb, migrated by `normalizeState`)

| Field | Used by |
|---|---|
| `previousRoom: RoomId \| null` | Smoke Bomb (set on every arrival, any method) |
| `bypassed: RoomId[]` | Cloak: the room is passable for this team, **not** in `completed`, no loot; its CA bonus stays open (owner 2026-10-16) |
| `armed: { item, since }[]` | Greedy Hands, Scavenger Bag, Mimic Lure |
| `pouched: Record<ItemType, number>` | Sealed Pouch: units protected from theft; using a pouched item un-pouches it; "take out" discards the pouch |
| `intel` | per-room knowledge beyond fog: `kind`, `content` (task / chest), `exits`; `sightings` (Tracking Rune snapshot); `footprints`; `hints` (compass) — see `sys-06` |
| `taskModifiers: { id, target: {room} \| 'next-monster' \| 'next-boss', delta, source }[]` | Curse of Burden (+), Cursed Shrine (+), Blood Altar (−); points requirements move by `taskModifiers.pointsStep` per delta, stacking capped by `taskModifiers.maxStack` |
| `rewardModifiers` | Blood Altar "better next Monster reward", Cursed Shrine "better boss loot" |
| `contract: { id, task, progress, lockedRoom, by } \| null` | Blood Contract: while set, NO dungeon task (room or boss) can progress; the room's progress is kept |
| `contractOffer: { tasks, rolledAt } \| null` | the caster's 3 rolled Blood Contract tasks (same offer on refresh) |
| `encounter: { kind: 'mimic' \| 'bait', task, progress, room } \| null` | Mimic fights and bait traps: tracked before the room's own task |
| `pendingRewards: PendingReward[]` | reward offers waiting for a choice (§6) |
| `portals: RoomId[]` | Ancient Portal rooms activated by this team |
| `specialUses: Record<RoomId, number>` | Anvil / Joker / Altar use limits |
| `shrine: { room } \| null` | Cursed Shrine active for the next boss |
| `ca: { roomBonus, halls: Record<RoomId, { choice }>, doors: string[] }` | CA objectives and challenge-door unlocks |

contract-03 (2026-11-16): with `contract.locksOptional` (default) the contract is routed BEFORE an encounter, which is frozen too; the unit that completes the contract clears it and the frozen task carries on.

Progress is per room today and reset on move. A locked (Blood Contract) task keeps its progress because the team
stays in that room; if the team leaves by an item, normal move rules apply (Smoke Bomb abandons the attempt).

**Cloak decision:** the room counts as **bypassed**, not completed: the team may walk through it again, but it gives
no Monster reward, no CA bonus, and does not count as "completed" for Bait Chest, stats or boss placement.

Event-wide tables (Postgres, created by migration): `item_events`, `reward_log`, `boss_clears` (event, boss room, team,
place; unique (event, boss room, team) and (event, boss room, place)), `room_traps` (bait chests), `ca_completions`.
Chest race rule stays (`chest_openings`).

## 6. Rewards

**Generator** (pure, seeded; `shared/src/game/rewards.ts`): `roll(pool, rules, rng, {rarity?, minRarity?, maxRarity?, excludeIds?})`
(`rarity` forces one, e.g. boss placement).
Rarity first (`rewards.pools[pool].rarityWeights`), then an item of that rarity from the pool
(`rewards.pools[pool].itemWeights`, default 1 each). No item at the rolled rarity → `rewards.rarityFallback`
*(dev default: next lower, then next higher)*.

Pools *(dev defaults, owner to balance)*:
- `buff`: rarity weights common 55 / uncommon 28 / rare 14 / legendary 3; items = every item whose Pool column in §3 says
  `buff` (Null Shard included; runes never).
- `sabotage`: rare 92 / legendary 8; items = curse-of-burden, thiefs-hand, bait-chest, tracking-rune, blood-contract,
  swap-stone (`itemWeights['swap-stone']` 0.5).
- `general` (chests, vault, boss placement, anvil/joker targets, CA rewards): all items except runes, the pool's own weights.

**Pending reward lifecycle** (persisted in `pendingRewards`, survives reload):
1. A Monster Room is completed → the server **draws** the pool: **Buff** with `rewards.buffChance` *(0.7)*, else
   **Sabotage** (owner 2026-10-16: no team choice, 70 / 30). The Forager's Pouch draws the same way.
2. The server rolls at once → `{ stage: 'offer', items }` (`drawPoolOffer`; old saved `choose-pool` entries still
   answer through the choose-pool route). Armed **Greedy Hands** → 3 distinct items of the same rarity, pick 1
   (other 2 discarded). Held **Lucky Coin** → may reroll the offer once per coin (same generator call: same pool,
   rarity re-rolled unless `luckyCoin.keepRarity` *(dev default false)*).
3. Accept → inventory; `reward_log` row (source, pool, rarity, item, modifiers).
4. Unanswered offers auto-resolve when the team **leaves the room** (`rewards.autoPool` *(dev default 'buff')*, first
   Greedy option) so nothing blocks movement.

Chest rewards also become offers (chest contents → `offer` stage) so Lucky Coin / Greedy Hands apply to them; this
changes `openChest` / `openChestForTeam` and the `anim-01` flow (owned by `reward-02`).

`rewardModifiers: { id, target: 'next-monster' | 'next-boss', extraRolls, minRarity?, legendaryChanceBonus?, source }[]`
— Blood Altar uncommon offering *(dev default: next Monster reward min `uncommon`)*; Cursed Shrine (§7).

Extras on Monster completion: armed **Scavenger Bag** → +1 `common` from the `general` pool (separate offer, consumed);
rune drop → `rewards.keyDropChance` *(dev default 0.15)* rolls a rune drop (independent of pools): while the labyrinth holds a vault this team has not opened, it is a **Vault Rune** with `rewards.vaultRuneChance` *(dev default 0.3)* (owner 2026-10-14: "some key drops become a Vault Rune"), otherwise nothing (the Shortcut Rune is gone since 2026-10-15; the Vault Rune keeps its old rate). Bypassed rooms give nothing.

**Boss placement:** first / second / third team to clear a labyrinth's boss gets a `legendary` / `rare` / `common`
from `general` (`bossPlacement.rewards` *(dev default `['legendary','rare','common']`)*, 4th gets none). Cursed Shrine
adds its bonus on top (§7).

## 7. Room types

`RoomKind` grows: `anvil`, `joker`, `shrine`, `vault`, `altar`, `ancient-portal`, `hall`. Chest rooms gain a
`mimic` flag. Challenge doors are an **edge** property (`Edge.challenge = { caId }`), not a room.

**Distribution** (`rooms.distribution`, scaled to the labyrinth's room count *n*; dev defaults for n≈49):
monster ≥ 0.62·n (≈ 30–34), chest 5–7, special 4–6 (picked from `rooms.specialPool` with per-kind weight and max per
labyrinth — not every kind appears), trial 1–2, entrance 1, teleport 1, the rest monster. `hall`: max 1 per labyrinth,
`ca.hall.perBoard` [2, 3] Halls over the board, picked per board by seed (owner 2026-10-15: "at least 2 hall of champions over the 3 boards"). `ancient-portal`: 0 or ≥ 2 in a labyrinth (one alone is useless). `vault`: on a dead end behind
a vault barrier (`Edge.door.key = 'rune:vault'`: the Vault Rune, or a Null Shard by chance); `vault` and `crypt` get a carved dead end when no natural one is free; the soft-lock validator exempts
rooms whose only way in is a door. The generator stays deterministic per seed; the validator guarantees: monster rooms are the majority; the
teleport (boss) is reachable **without** runes, vaults or challenge doors, and Hall rooms are never required pass-through rooms
(not bridges on the keyless route).

| Kind | Task inside | Rule summary | Config |
|---|---|---|---|
| chest | no | **every team loots every chest once, its own seeded roll** of as many `general` items as the chest holds (owner 2026-10-17; no race, `chest_openings` no longer written; this team's emptied = `specialUses[room]`); normal or **mimic** (`rooms.mimicChance` 0.25, never a key chest): opening reveals it to the team (`intel.mimic`), nothing given; Fight → the chest's `mimicTask` (from `mimic.taskPool`, ~½ a Monster Room) as the team's encounter, drops go to it first; done → `mimic.fightItems` (2) general items pop up as one offer and the chest is the team's emptied; walking out drops the fight and its progress; every team its own mimic, no reservation (owner); Detector (on a known, not-emptied chest the team has not answered yet) tells this team mimic or not and adds "Steal": `mimic.stealItems` (1) general item pops up, no fight, the chest is the team's emptied | `mimic.*` |
| anvil | no | sacrifice 2 items of the same rarity → an offer (pops up like a reward) of 1 random `general` item of the next rarity; items the team already has weigh `anvil.ownedWeight` 0.25 (owner 2026-10-16: fewer dupes); not Legendary, not runes / progression items; items in the Sealed Pouch may not (owner 2026-10-16) | `anvil.usesPerTeam` 1 |
| joker | no | sacrifice 1 → an offer (pops up like a reward, owner 2026-10-16) of 1 different random `general` item of the same rarity (never the same id; legendaries too); items the team already has weigh `joker.ownedWeight` 0.25; not runes / progression items, not items in the Sealed Pouch (owner); no other item of that rarity → refused | `joker.usesPerTeam` 1 |
| shrine | no | activate (after seeing risk + reward) → next boss task +`shrine.bossDelta` (1), boss loot `shrine.reward` = { `extraRolls` 1, `minRarity` 'rare', `legendaryChanceBonus` 0.1 } (paid even at 4th+ place; leaving the boss unbeaten puts the +1 back on the next boss; one curse at a time, each shrine once per team); only this team | `shrine.*` |
| vault | no | vault barrier: Vault Rune / Null Shard; walking in the first time pops up `vault.reward` as one offer (dev: 1 guaranteed rare + 1 general roll; Greedy Hands / Lucky Coin apply), once per team, each team its own copy; no room modal | `vault.*` |
| ~~trial~~ | — | **REMOVED 2026-10-16 (owner): the Hall of Champions covers the optional hard challenge.** |
| altar | no | destroy 1 item (loose, no rune / bone item; legendary not offerable, owner 2026-10-16): common → the task of every room next to the altar (the hero names them); uncommon → next Monster Room +1 item ≥ rare, +10 % legendary (the shrine's bonus, owner); rare → next boss −1 (min 1) | `altar.offerings`, `altar.usesPerTeam` 1 |
| ancient-portal | no | entering wakes it for the team (any way in); with ≥ 2 awake in the labyrinth, travel between them from any awake portal: free and unlimited (owner 2026-10-16), never across labyrinths, refused while a crypt holds the team; lands by the normal arrival rules and settles like walking out | – |
| hall | CA, optional | 3 CA challenges of rising tier; pick 1, the other 2 close for the team | `ca.hall.*` |
| crypt | yes, committed | behind a **crypt barrier** (only the Bone Rune, §7a); see the task + relic first, Leave allowed until **Start**; after Start no way out until done; clearing it grants the labyrinth's **relic**; once per team | `crypt.*` (§7a) |

### 7a. Crypts, Bone Rune shards and relics (owner 2026-10-10, `item-13`)

**Where:** one crypt in each labyrinth listed in `crypt.relics` (dev: labyrinth 1 → `tomb-seers-eye`, labyrinth 2 →
`foragers-pouch`; the third labyrinth has **none**). Always on a **dead end** behind a bone door
(`Edge.door.key = 'rune:bone'`; no other rune, no Null Shard); the validator exempts it like the vault.

**Bone Rune Shards → Bone Rune** (named Bone Fragments until 2026-10-18) (the Bone Key until barrier-03)**:** completing a Monster Room in a labyrinth with a crypt drops a Bone Rune Shard with
`crypt.fragmentChance` (dev 0.25). A team holds **at most 3 fragments or 1 rune**: the third fragment forges into the
Bone Rune at once (one hotbar stack, then the rune), and no more fragments drop for that team in that labyrinth once it
holds the rune or has opened the crypt. Fragments and rune are **progression items**: not in any reward pool, not
stealable, not sealable, no anvil / joker; they work only in the labyrinth they were found in and **vanish when the
team enters the next labyrinth**. The rune is used up when it opens the crypt barrier; the barrier stays open for that team.

**Inside:** the panel shows the crypt task and the relic before anything happens. **Leave** walks back out the way
the team came; **Start** commits. From Start until the task is done the team cannot leave: Smoke Bomb, Recall Stone
and Random Teleport are refused, and a rival's Swap Stone can neither pull the team out nor swap anyone in. The start
panel SAYS this in plain words before the team commits. Task: one from `crypt.taskPool` (admin-editable list in the
event rules, sized ~2–3× a Monster Room). Built 2026-10-11 (crypt-04): the task is picked per crypt at board generation; Start is refused during a Blood Contract; "Leave" = close the modal and walk back out; the run is `TeamState.cryptRun` and the progress router's `crypt` tracker. Every team can clear every crypt once, with its own rune.

**Relics:** permanent passive buffs for the clearing team, kept for the rest of the event, never stolen or lost.
Standalone: they expand a dungeon rule for the team, never touch items or rivals.

| Relic | Labyrinth | Passive |
|---|---|---|
| Tomb-Seer's Eye | 1 | Rooms **two steps** from a visited room show their **kind** (not task, not contents) — one ring beyond the normal fog — plus the passage leading into each from the fog (owner 2026-10-11), never their other exits |
| Forager's Pouch | 2 | Every logged drop **worth `crypt.pouchMinValue` (100k) gp or more** (Dink's GE price × quantity, one per loot line) that counts toward **no** task fills the pouch; at `crypt.pouchSize` (10) it gives **one roll from the normal Monster Room drop table** (the pool drawn 70 / 30 Buff / Sabotage) and starts over |

State: `relics: RelicId[]`, `pouch: number`, `crypts: LabyrinthId[]` (crypts opened); fragments and the rune are inventory items (`bone-fragment`, `rune:bone`, activation `carried`) dropped on entering another labyrinth. Rules: `crypt.relics` (by labyrinth order), `crypt.fragmentChance`, `crypt.fragmentsPerKey` (fragments per Bone Rune; the name is kept so stored overrides stay valid). Shown as chips in the
team's effects row (pouch with its count).

Boss room (existing) integrates: Cursed Shrine, Boss Locator, Dungeon Compass, CA (bonus objective), placement rewards.

## 8. Combat Achievements

**Registry** (`shared/src/game/ca.ts` `CA_REGISTRY` data + `validateCaRegistry`, checked at server start; not code branches; per event `ca.enabled` / `ca.disabled` id lists, lookup `caFor(rules, { context, activity?, tier? })`; admin list `GET /api/admin/events/:id/ca`): `id`, `name`, `activity` (matches
a task's `activity`, e.g. `corrupted-gauntlet`), `officialTier`, `dungeonTier` (`hard | extreme | prestige` — no easy tier, owner 2026-10-15,
our own judgement), `contexts` (`monster-bonus | hall | challenge-door | prestige`), `expectedMinutes`, `repeatable`,
`detection`, `enabled`, optional `rewardOverride`.

**Detection** (`ca-03`):
- `ca-unlock`: Dink `COMBAT_ACHIEVEMENT` payload, task name matched. Repeat completions work when the player turns ON
  the OSRS setting "Combat Achievement Tasks – Repeat completion" (Dink then fires again for an owned task), so CAs
  are repeatable; the Dink setup page tells players to switch it on. A repeat is told apart by `totalPoints` not rising.
- `kill-time`: Dink `KILL_COUNT` whose `extra.time` (ISO-8601 duration) is strictly under the CA's `underSeconds`
  for its `boss`; no time → no match. Repeatable.
- `manual`: screenshot proof approved by an admin (`manual-upload-approval`, not built yet).
- Built (ca-03, 2026-10-15): `parseDinkPayload` → `casCompletedBy(rules, signal)` (shared, enabled CAs only) →
  `recordCaCompletion` (`server/src/game/ca/service.ts`, under the team lock) writes `ca_completions` rows (source
  `dink-ca | dink-kill | manual | admin`, status `counted | undone`, the team's room in `tile_id`). A Dink retry
  (same body hash inside `dink.replayWindowSeconds`) changes nothing; the same CA from the same team inside
  `ca.teamWindowSeconds` *(300)* is one completion (a group kill sends one Dink per member). Admin: the CA panel lists
  completions with Undo (`POST /api/admin/ca-completions/:id/undo`, logged `ca.undo`; the row stays, `undone`).
  Nothing is granted yet: the bonus / Hall / prestige features (ca-04 …) read the rows.

**Tier rewards** (`ca.tierRewards` `{ items, rarity }`, owner 2026-10-15): hard → 1 uncommon; extreme → 1 rare;
prestige → 1 legendary; no badge, no bonus rolls. `grantCaReward` (`shared/src/game/pending.ts`) makes it a normal offer
from the general pool (sources `ca-bonus | ca-hall | ca-door | ca-prestige`; Greedy Hands and Lucky Coin apply).

**Contexts:**
- Monster-room bonus: at generation `ca.monsterBonusChance` (0.15) of eligible rooms (activity has an enabled CA with
  context `monster-bonus`), `ca.monsterBonusMaxPerLabyrinth` 3. Visible with the room's task. Counts only while the
  team is in that room and its task is not done yet (owner 2026-10-15: "the CA must be completed in the task, if the
  room is cleared the CA extra disappears" → state `missed`; grace `ca.clearGraceSeconds` *(30)*: a CA still pays when
  the drop that cleared the room landed that recently, since one kill's drop and kill time are two Dinks in either order); never blocks the room; skipping the room (Cloak, Smoke Bomb) does not close it (owner 2026-10-16), only clearing it does. Built (ca-04, 2026-10-15): `addCaBonuses` in
  `grid.ts` (own seeded stream, walking order, `Room.caBonus = { caId }`), `caBonusOn` (`shared/src/game/caBonus.ts`)
  called by `recordCaCompletion` → a `ca-bonus` offer of the CA's tier reward in the room, `TeamState.ca.roomBonus`
  += room; view `RoomView.caBonus = { caId, state: open | done | missed, reward }`; validator checks the room's activity. The
  CA bonus rules (chance, max, `ca.enabled` / `ca.disabled`) shape the board, so they're locked while an event runs.
- Challenge Doors: DROPPED (owner 2026-10-15); the lines below are history.
- Hall of Champions: 3 challenges, slot tiers `ca.hall.slots` `[hard, extreme, prestige]`, a **time limit** from the choice (`ca.hall.timeLimitMinutes` 60, owner 2026-10-15), distinct activities (owner 2026-10-15: none easy); 2–3 Halls per board (`ca.hall.perBoard`).
  Built (ca-06, 2026-10-16), `shared/src/game/hall.ts`:
  - Generation: `Room.hall = { slots }`, the three difficulties. The Hall sits on a dead end with an open way in (validator: exactly one edge, no door). A labyrinth gets no Hall when a tier has no CA to draw (`hallCanOffer`).
  - Choice, a blind pick (owner 2026-10-16): room action hall `choose { slot }` draws a CA of that tier, unseen before, → `TeamState.ca.halls[room] = { choice, caId, state: 'active', at, until, from }`.
  - Payout: the drawn CA, completed in the Hall before `until`, pays its tier reward as a `ca-hall` offer → `done`.
  - Leaving the Hall during the trial → `abandoned` (`hallLeft`, applied in `withTeamStates`).
  - Expiry: past `until` the team is relocated to `from` → `expired` (`expireHall`). It runs on every locked load, plus a 10-s server sweep (`expireHallTrials`).
  - Anything but `active` = the Hall is spent for the team. View `RoomView.hall = { slots: [{ tier, reward }], minutes, run? }`; there's no CA in it before the pick.
- Challenge Door: an extra edge (never a bridge of the keyless spanning route); opens permanently per team on
  completion by any member after the team has discovered it (`ca.doors.requireDiscovery` true).
- One CA completion satisfies **every** active objective of the team for that CA at once (room bonus, Hall choice,
  door, prestige), so a non-repeatable CA is never "used up" by one context.
- Prestige: the Hall's Prestige difficulty, and nothing more (owner 2026-10-16). A prestige CA is never a Monster task,
  Monster bonus, Blood Contract task or on the required route. There is NO separate event-wide prestige list,
  announcement or badge; `ca.prestige.firstTeamOnly` and the `ca-prestige` reward source are unused leftovers.

## 9. Concurrency and persistence

- Every state change goes through `withTeamStates(db, teamIds, fn)`: one transaction, `SELECT … FOR UPDATE` on the
  involved `team_state` rows **in team-id order** (no deadlocks), plus event tables inside the same transaction.
- The Dink webhook, admin fixes and item use all use it: a drop and a Thief's Hand cannot overwrite each other.
- Board-wide races (chest claims, boss places, trap firing) are decided by unique constraints inside the transaction.
- Team control (owner 2026-10-01): every member controls the hero. Each team action carries the `stateVersion` the player
  saw; if the team changed meanwhile it is refused as `stale` (nothing written, item kept). First answer wins on pending
  choices; the feed names the acting member; every item use is explained and confirmed first (owner). No captain
  (`sys-16-team-control-guard`). Built: `TeamState.rev` (raised on every write), `withTeamStates(…, seen)`, HTTP 409
  `stale`; the hotbar never uses an item on the tap: it explains it and asks (`itemPrompt`).
- RNG is server-side; seeded per action (`events.seed`, a new column added by `sys-01-rules-config`, + action id) so tests are deterministic. The client never rolls.

## 10. Sync and feedback

- WebSocket nudge (existing) to every affected team; views are re-fetched, so a reconnect always shows the truth.
- `TeamView.feed`: the last N events that concern the team (item used on you, blocked, reflected, reward, boss place),
  built from `item_events` / `reward_log` / `boss_clears` — survives reload.
- Board-wide announcements: boss placements, prestige completions (feed for every team; Discord later).
- Board visuals through the content kit and the owner's one-part-at-a-time rule (`sys-15`, `room-types-17`).

## 11. Not built

No tickets for Oracle Chamber, Forgotten Library, Fountain of Fortune, Gambler's Den, Merchant / Tomb Trader.

## 12. Owner answers (2026-10-01, `sys-00-spec-signoff`)

1. **Rival positions:** only in rooms the viewing team can see — `visibility.rivals: 'in-sight'`.
2. **Kill-count tasks:** allowed. Dink `KILL_COUNT` (`extra.boss`, `count`, `time`, `isPersonalBest`, `party`) fires on
   "Your X kill / chest / completion count is" messages — bosses, Barrows chests, Gauntlet, raids — at the player's
   Dink kill-count interval (must be **1**). Progress = increase of `count` per player + boss during the event (first
   message counts 1), never the total, so pre-event kills cannot be stacked.
3. **Contract size:** reference = **about 90 minutes for a team of 4 at realistic kill rates** (owner 2026-11-16,
   second pass: bosses have downtime, "around 20 kills per hour at zilyana, maybe even less", never the best
   kills per hour). Rate = the OSRS Wiki money making guide's listed kills per hour × 0.7; a task's minutes come
   from `contractMinutes`, `contract.targetMinutes` *(dev default [75, 105])* bounds the pool. Earlier answers:
   30–60 min (2026-10-01), 2 hours at EHB rates (2026-11-16, first pass — really about 4 hours).
4. **Keys:** ~~metal keys stay; vault doors take any metal~~ → replaced 2026-10-14 by rune stones (barrier-03): Shortcut Rune, Vault Rune, Bone Rune, Null Shard.
5. **Old items:** Dash and Skip dropped; Thief's Hand replaces Steal; Clairvoyance = one room; old tickets deleted.
6. **Protection order:** Mirror Charm first, then Shield.
7. **CA repeats:** OSRS setting "Combat Achievement Tasks – Repeat completion" ON → Dink re-sends completions → repeatable.
8. **Locked rooms:** keep shortcut + lookout in `locked-rooms-01-rules`. *(2026-11-28: ticket closed — shortcuts dropped 2026-10-15, lookout covered by the scouting items.)*
9. **Blood Altar common:** reveal the task of every room next to the altar.

## 13. Ticket map

See `.daedalus/tickets/` — prefixes `sys-` (foundation), `item-`, `contract-`, `reward-`, `boss-reward-`,
`room-types-`, `ca-`. Recommended order in `.daedalus/PROGRESS.md` (Dungeon systems).
