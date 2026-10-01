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
| 17 | Light sabotage + shield | planned | Sabotage never extremely punishing; shield blocks one sabotage |
| 18 | Dash + Skip items | planned | Dash: move 2 tiles after completing one; Skip: leave current tile without completing (rare) |
| 19 | Mimic chests | planned | Chest that is a mini-task before the loot |
| 20 | One-way tunnels / trapdoors | planned | Must not create soft-locks |
| 21 | Agility shortcuts | planned | Harder tile that skips part of the map |
| 22 | Secret "???" tiles | planned | Mentioned in rules as "secrets exist", never explained |
| 23 | Rulebook page | planned | Explains every tile type and item openly (locations/contents stay hidden) |
| 26 | Clairvoyance item | planned | Click a map spot: rooms in the 3x3 cells around it are permanently revealed (not visited) for that team |
| 27 | Steal item | planned | Take one random item from a chosen team; consumed even if they hold nothing; counts as sabotage |
| 28 | Standalone boss room via teleport | in progress | Boss room is its own bigger kit room beside the grid, blacked out until reached, only through a teleport in one of the farthest rooms (entering asks "go to the boss?", no way back); after the boss a big door asks to continue; optional locked doors hide treasure / shortcut / lookout / mimic; labyrinth sizes 7×7, 6×8, 10×5 (done); tickets `boss-teleport-00…05`, `board-layouts-01`, `locked-rooms-01-rules`, `boss-exit-door` |
| 29 | Board animations | planned | Chest opening (item bursts out with particles, shown big), then token walk, gate raise, teleport, task done, boss defeated; tickets `anim-01…02` |
| 30 | Inventory hotbar + item icons | in progress | Minecraft-style fixed hotbar of item slots (icon + count), items used from it; one pixel-art icon per item through the content kit; tickets `item-icons-01`, `inventory-hotbar` |
| 31 | Reusable animated portal | planned | Theme-neutral magical teleport sprite (idle loop first, states later), reused in every dungeon type and by the boss teleport; spec `art/PORTAL.md`, tickets `portal-00…04` |

## Later

| # | Feature | Status | Notes |
|---|---------|--------|-------|
| 24 | In-app board editor | planned | |
| 25 | Stats, timeline, past events | planned | |
