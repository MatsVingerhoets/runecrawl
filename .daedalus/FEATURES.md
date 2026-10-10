# Features & backlog

> The WHAT. Each feature has a status: planned / in-progress / done / dropped.
> Keep the status current — this is the shared to-do list for you and Daedalus.

## v1 — Step 1: playable core

| # | Feature | Status | Notes / acceptance criteria |
|---|---------|--------|------------------------------|
| 1 | Monorepo scaffold (client + server + shared), Dockerfile, CI | done | `npm test`/`lint` green in CI; Docker image serves client + API on PORT |
| 2 | Postgres schema + migrations on startup (Drizzle) | done | Users, teams, events, boards, team state, drops, inventory; migrates on boot |
| 3 | Keycloak OIDC auth + admin role | done | Every API/WS call verifies the token; admin endpoints require the admin role; users mapped by Keycloak sub |
| 4 | Board model + game engine (pure, test-first) | done | Multi-labyrinth graph with boss gates; placeholder board; move one tile by choice after completing current tile; never through locked doors; soft-lock validator |
| 5 | Fog of war | done | Only visited + adjacent rooms sent to a team; hidden rooms/chest contents never leave the server |
| 6 | Drop-only tile tasks | planned | Each tile has a drop requirement (item(s), count) |
| 7 | Dink webhook auto-detection | done | Drops matched to player RSN → team's current tile; counts immediately; pre-event drops ignored |
| 8 | Manual screenshot fallback | planned | Upload stored under DAEDALUS_DATA_DIR; daily event password must be visible; admin approves before the team can continue; metadata read but never trusted |
| 9 | Admin panel | done | Users + RSNs, teams, event + daily passwords, approve uploads, undo drops, fix team position/state |
| 10 | Live shared board (PixiJS) | done | All team tokens, live via WebSocket, pixel-art dungeon look, mobile-friendly |
| 11 | Dead-end chests, keys, locked doors | done | Chest contents hidden until opened; keys unlock doors |
| 12 | Team inventory | done | Items held per team, used via server-validated actions |
| 13 | Discord bot with commands | planned | Posts key moments; `/status`, `/board`, `/team`, `/stats`, `/time` |
| 14 | Themed Keycloak login (Keycloakify) | planned | Login theme matches the app's pixel-dungeon style |

## v1 — Step 2: done before the first event

| # | Feature | Status | Notes / acceptance criteria |
|---|---------|--------|------------------------------|
| 15 | Random events | planned | Genie (bonus), Evil Chicken (lose a turn), Freaky Forester (side task), … |
| 16 | Warps (fairy rings / spirit trees) | planned | Possibly hidden until discovered |
| 17 | Light sabotage + shield | planned | Replaced by the final item list (2026-10-01): sabotage pool + Shield / Mirror Charm / Portal Anchor / Sealed Pouch; see #32 |
| 18 | Dash + Skip items | dropped | Owner 2026-10-01: not in the final item list (Skip ≈ Cloak of Invisibility) |
| 19 | Mimic chests | planned | Now `room-types-04…07` (mimic chests, Mimic Detector, Mimic Lure, Bait Chest); see #33 |
| 20 | One-way tunnels / trapdoors | planned | Must not create soft-locks |
| 21 | Agility shortcuts | planned | Harder tile that skips part of the map |
| 22 | Secret "???" tiles | planned | Mentioned in rules as "secrets exist", never explained |
| 23 | Rulebook page | planned | Explains every tile type and item openly (locations/contents stay hidden) |
| 26 | Clairvoyance item | dropped | Merged into #32: Clairvoyance now reveals one chosen room (`item-10-room-scouting`) |
| 27 | Steal item | dropped | Merged into #32 as Thief's Hand (`item-07-thiefs-hand`) |
| 28 | Standalone boss room via teleport | in progress | Boss room is its own bigger kit room beside the grid, blacked out until reached, only through a teleport in one of the farthest rooms (entering asks "go to the boss?", no way back); after the boss a big door asks to continue; optional locked doors hide treasure / shortcut / lookout / mimic; labyrinth sizes 7×7, 6×8, 10×5 (done); tickets `boss-teleport-00…05`, `board-layouts-01`, `locked-rooms-01-rules`, `boss-exit-door` |
| 29 | Board animations | planned | Chest opening (item bursts out with particles, shown big), then token walk, gate raise, teleport, task done, boss defeated; tickets `anim-01…03` (`anim-03-hero-run`: heroes run between rooms, owner 2026-10-01) |
| 30 | Inventory hotbar + item icons | in progress | Minecraft-style fixed hotbar of item slots (icon + count), items used from it; one pixel-art icon per item through the content kit; tickets `item-icons-01`, `inventory-hotbar`; hotbar done 2026-10-01 (owner: "good for now"), icons continue in `item-12-icons-final-list`; item-use modal in progress (owner brief 2026-10-01, spec `art/ITEM-MODAL.md`, tickets `item-modal-00…05`; frame, plaque, buttons and the stand-in bundle icon approved 2026-10-02, `itemIcon()` fallback in hotbar + modal; modal complete 2026-10-02: component `item-modal-03` (hotbar tap opens it, speech-bubble prompt retired) and texts `item-modal-04` approved; icons continue in `item-12`, idle loops in `item-anim-01` → replaced 2026-10-09 by the Item Showcase: static sprite presented by a code-drawn showcase, one shared animation with a colour family per rarity — approved in the real modal 2026-10-10, `item-anim-01` done) |
| 31 | Reusable animated portal | planned | Theme-neutral magical teleport sprite (idle loop first, states later), reused in every dungeon type and by the boss teleport; spec `art/PORTAL.md`, tickets `portal-00…04` |
| 32 | Item system (29 final items; Skeleton Key removed 2026-10-10) + reward pools | in progress | Owner brief 2026-10-01, spec `docs/DUNGEON-SYSTEMS.md`; Buff / Sabotage pools after each Monster Room, boss placement rewards (1st Legendary, 2nd Rare, 3rd Common), Blood Contract; tickets `sys-*`, `item-*`, `contract-*`, `reward-*`, `boss-reward-*`; registry + use-item pipeline + team-control guard + hostile chain done 2026-10-01 (`sys-02`, `sys-04`, `sys-16`, `sys-05`); item-use modal done 2026-10-02; item effects started 2026-10-02: Cloak (`item-02`), Smoke Bomb (`item-03`), Recall Stone + Random Teleport (`item-04`) usable from the modal; intel layers `sys-06` done 2026-10-02 (view + SCOUTED fog state); locators `item-09` done 2026-10-02 (Boss Locator, Dungeon Compass, Ancient Compass; hint line in the panel); rival visibility `sys-07` done 2026-10-02 (in-sight tokens, Tracking Rune ghosts); `item-11` done 2026-10-02 (Tracking Rune, Treasure Map, Footprints); board select mode `sys-12` done 2026-10-02 (rooms / chests / gates picked on the board, confirm in the hero's bubble); scouting `item-10` done 2026-10-02 (Clairvoyance, Cartographer's Ink, Oracle Eye; direction step in the modal = first `sys-13` picker); pickers `sys-13` done 2026-10-02 (direction / team / own-item steps inside the modal); Thief's Hand `item-07` done 2026-10-02 (first hostile effect through the chain; hero reports stolen / blocked / reflected); Sealed Pouch `item-08` done 2026-10-02 (seal from the own-item picker, brass badge, take-out from the item's modal); Swap Stone `item-05` done 2026-10-02 (same-labyrinth picker, both relocate, Anchor / Shield block); task modifiers `sys-08` + Curse of Burden `item-06` done 2026-10-02 (effective task per team, "(was n)" in the panel); event feed `sys-11` done 2026-10-02 (item uses from both sides, toast for a rival's action; rewards / announcements / moves join with their tickets); gate openers `item-01` done 2026-10-02 (Lockpick Set roll, Skeleton Key); reward generator `reward-01` done 2026-10-02 (seeded `roll` / `rollDistinct`, fallback, pool validation); progress router `sys-10` done 2026-10-02 (drop routing encounter → contract → trial → room, `drops.tracker`, Dink replay window, tracker-aware admin undo; kill path waits for `sys-09`); pending rewards `reward-02` done 2026-10-02 (Monster Room → Buff / Sabotage choice → offer → accept, key drops, auto-resolve on leaving, `reward_log`, reward feed lines, RewardModal); Scavenger Bag `reward-06` done 2026-10-02 (armed bag → extra common offer after the pool choice); Greedy Hands `reward-05` done 2026-10-02 (pick 1 of 3 of one rarity, `choice` offers, `reward_log.offered`); Lucky Coin `reward-04` done 2026-10-02 (offers remember their roll, reroll route + button, item log line); boss placements `boss-reward-01` done 2026-10-03 (advisory-locked places, legendary / rare / common offers, voided on undo); `boss-reward-02` announcements 2026-10-03: board-wide feed line, panel standings, held placement modal before the door prompt (badge sprite → `boss-reward-03`, owner's pick); reward history `reward-07` done 2026-10-03 (team "Your rewards" list, admin table + filters + CSV + pool balance); next room types (`room-types-01`) |
| 33 | Retro HUD (text panel retired) | done | Owner 2026-10-03: no text lists on the play screen. `hud-01` task plaque, `hud-02` own-room taps (chest / prompts) + glowing reward bag + armed markers, `hud-04` `TextBoard` admin-only behind "text panel", Dink setup in a header menu, errors as a toast. `hud-03` journal built and dropped by the owner ("does not fit the UI"). `hud-05` (done 2026-10-03): HUD row + team panel span the board's width, slots at integer scale (84 px desktop), taller board. Open homes: boss badge `boss-reward-03`, hint marks `sys-15`, chest item animation `anim-01` after `item-icons-01` |
| 34 | Team Activity & Active Effects panel | done | Owner brief 2026-10-03 (`docs/TEAM-ACTIVITY-PANEL.md`): own team's latest tracked drops (player / item / boss / time, `rules.dropFeed` filtering) + data-driven active effects with progress; generic retro HUD panel under the hotbar; tickets `team-panel-01-latest-drops` (done 2026-10-03, owner approved: `rules.dropFeed`, `drops.npc` + `ignored` status, `TeamView.recentDrops`, `TeamPanel.tsx`), `team-panel-02-active-effects` (built 2026-10-03: `shared/src/game/effects.ts` `activeEffects`, `TeamView.activeEffects`, generic rows with icon / description / condition / progress bar; owner approved), `team-panel-03-effect-icons` (done 2026-10-04: one row of icon chips with count / progress bar / rim by ending, retro tooltip, "+N" overflow; dev `?effects=N` placeholders; owner approved) |
| 35 | Design-system page | done | Dev route `/design`: every sprite made (items in hotbar slots at all three sizes, UI chrome, room kit, content, boss room, portal, wear overlays) in grids per art spec, family cards with frames / states / parts, both palettes; index written by `scripts/design-index.mjs` in `art:build`; ticket `design-system-01` (done 2026-10-03) |
| 33 | Special room types | planned | Chest (+ mimic), Smith's Anvil, Joker's Room, Cursed Shrine, Sealed Vault, Trial Chamber, Blood Altar, Ancient Portals; picked per dungeon from a configurable pool, Monster Rooms stay the majority; tickets `room-types-*` |
| 34 | Combat Achievement challenges | planned | Optional only: CA bonus on Monster Rooms, Hall of Champions, Challenge Doors, Prestige; own dungeon difficulty tiers; tickets `ca-*` |

## Later

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 24 | In-app board editor | planned | |
| 25 | Stats, timeline, past events | planned | |
