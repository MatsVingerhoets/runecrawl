---
title: Rewrite item texts for the modal
status: doing
created: 2026-10-01
updated: 2026-10-02
---

The modal shows the registry text as-is, so every item gets 1–3 short sentences (effect, consequence, restriction — e.g. Cloak: "Skip the current room. The room counts as passed, but gives no reward. Cannot be used in boss rooms."), plus an optional `warning` (hostile / one-way) and the "why not" reasons used when Use item is disabled. Lives in `shared/src/game/items.ts`; no text inside the modal code.

Acceptance criteria:
- [x] All 30 descriptions rewritten in short sentences, checked against the item tickets' rules
- [x] `warning` for hostile and one-way items; reasons for every disabled case
- [ ] Owner reads and approves the full list (one table in this ticket)
- [x] `items.test.ts` checks every item has a description of at most 3 sentences

**Progress 2026-10-02:** texts rewritten in `shared/src/game/items.ts` (`description`, new `warning`, `ITEM_REASONS` for the disabled cases: held / Lucky Coin reroll / no fitting door / not built yet); the modal reads all of them (`client/src/game/itemModal.ts`, `ItemModal.tsx` — no text in the modal code). Test: 1–3 sentences, ≤ 170 chars, hostile items warn, one-way = Random Teleport / Recall Stone / Smoke Bomb. Captures `/art/item-modal-text-thief.png`, `/art/item-modal-text-swap-phone.png`, `/art/item-modal-text-smoke.png`. Waiting for the owner to read the list below.

Full list (from the registry):

| id | Name | Rarity | Description | Warning |
|---|---|---|---|---|
| `cloak` | Cloak of Invisibility | rare | Skip the room you are in. It counts as passed, but gives no reward. Not in a boss room. |  |
| `boss-locator` | Boss Locator | legendary | Shows the teleport room to the boss on your map. Kept if you already know it. |  |
| `shield` | Shield | common | Blocks the next hostile item used on your team. Used up when it blocks. |  |
| `mimic-detector` | Mimic Detector | uncommon | Tells you whether a chest you know about is a mimic. If it is, you may take one item from it without the fight. |  |
| `clairvoyance` | Clairvoyance | rare | Reveals one unrevealed room: what it is and what it holds. It does not complete the room. |  |
| `random-teleport` | Random Teleport | rare | Teleports your team to a random room in this labyrinth. Any task you were on is abandoned. Not from the boss room. | One way. Your progress in this room is lost. |
| `curse-of-burden` | Curse of Burden | rare | Raises a rival team's current Monster task by one. Between tasks, it hits their next one. One curse per team at a time. | Hostile. Their Shield blocks it, a Mirror Charm sends it back at you. |
| `thiefs-hand` | Thief's Hand | rare | Steals one random item from a rival team. Legendary and sealed items cannot be taken. Used up even if they have nothing to steal. | Hostile. Their Shield blocks it, a Mirror Charm sends it back at you. |
| `smoke-bomb` | Smoke Bomb | common | Escape the fight you are in. Your team returns to the room it came from, with no reward. Not from the boss room. | One way. Your progress in this room is lost. |
| `lucky-coin` | Lucky Coin | uncommon | Lets you reroll a reward offer once. Spent from the offer's Reroll button. |  |
| `recall-stone` | Recall Stone | uncommon | Takes your team back to this labyrinth's entrance. Any task you were on is abandoned. Not from the boss room. | One way. Your progress in this room is lost. |
| `tracking-rune` | Tracking Rune | rare | Shows where every rival team is right now. A snapshot: it does not follow them afterwards. |  |
| `ancient-compass` | Ancient Compass | legendary | Reveals the nearest special room you have not visited, and what kind it is. Kept if there is nothing left to find. |  |
| `bait-chest` | Bait Chest | rare | Leaves a mimic trap in a room your team completed. The first rival team to enter springs it. | Hostile. Their Shield blocks the trap when it springs. |
| `footprints` | Footprints | common | Pick a room you know. Shows whether rival teams have passed through it or completed it. |  |
| `lockpick-set` | Lockpick Set | common | Try to pick a locked door next to you. It may fail. Used up either way. |  |
| `swap-stone` | Swap Stone | legendary | Swaps your team's position with a rival team in the same labyrinth. Both teams abandon the task they were on. Not into or out of boss, teleport or vault rooms. | Hostile. Their Portal Anchor or Shield blocks it. It moves your team too. |
| `greedy-hands` | Greedy Hands | uncommon | Arm it now. Your next item reward offers three items of the same rarity, and you pick one. |  |
| `scavenger-bag` | Scavenger Bag | common | Arm it now. The next Monster Room you complete gives an extra common item. |  |
| `mirror-charm` | Mirror Charm | legendary | Reflects the next hostile item used on your team back at its user. Used up when it reflects. |  |
| `dungeon-compass` | Dungeon Compass | uncommon | Points the way to the teleport room to the boss: north, east, south or west. Never the room itself. |  |
| `mimic-lure` | Mimic Lure | rare | Arm it now. Your next normal chest turns into a mimic: beat it for a better reward. |  |
| `cartographers-ink` | Cartographer's Ink | uncommon | Reveals the exits of one unrevealed room: its doors and where they lead. Nothing about what is inside. |  |
| `skeleton-key` | Skeleton Key | rare | Opens any locked door next to you, vault doors too. Used up. |  |
| `sealed-pouch` | Sealed Pouch | uncommon | Seals one of your items so it cannot be stolen. The seal holds until you use the item or take it out. |  |
| `portal-anchor` | Portal Anchor | uncommon | Blocks the next item that would move your team against its will. Used up when it blocks. |  |
| `treasure-map` | Treasure Map | rare | Marks one chest in this labyrinth that nobody has opened yet. Not what is inside. |  |
| `oracle-eye` | Oracle Eye | rare | Pick a direction. Reveals what the next few rooms that way hold. |  |
| `blood-contract` | Blood Contract | rare | Pick one of three tasks and bind a rival team to it. Their dungeon tasks are frozen until they finish it. One contract per team at a time. | Hostile. Their Shield blocks it, a Mirror Charm sends it back at you. |
| `key:bronze` | Bronze Key | common | Opens a locked door next to you that takes a bronze key. |  |
| `key:iron` | Iron Key | common | Opens a locked door next to you that takes an iron key. |  |
| `key:steel` | Steel Key | common | Opens a locked door next to you that takes a steel key. |  |

Disabled reasons: held → "It works on its own while you carry it."; Lucky Coin → "It is spent from a reward's Reroll button."; key without a fitting door → "None of the doors here take this key."; effect not built / needs a picker → "This item cannot be used yet."
