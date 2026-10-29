# Project: runecrawl

> Source of truth for WHY this project exists. Daedalus reads this at the start of every session.

## One-line summary
A live, pixel-art dungeon-crawl bingo for Old School RuneScape: up to 4 teams of 4 friends (owner 2026-10-29; was 3) explore fog-covered labyrinths one room at a time over ~4–6 weeks (owner 2026-10-29; was ~2 weeks), where every room is an in-game drop they must obtain. The event ends when the first team finishes — one winner; most teams will not finish (owner 2026-10-29). Players put in ~4–10 h a day each and a team works on one room together.

## Vision
Teams explore original, fog-covered labyrinths one room at a time; each room is a drop task. RuneLite (Dink webhook) detects drops automatically and moves the game forward. Chests, keys, locked doors, warps, random events and light sabotage make every route a choice. Everyone shares one live board, where rival tokens show in the rooms your team can see, and a Discord bot keeps everyone up to date.

## Goals
- A fun, fair event among friends that feels like a game, not a checklist
- Real choices in every move: route, detour, and when to use an item
- Almost no admin work, thanks to automatic drop detection
- Impossible to cheat through the browser or the API (server is authoritative, hidden info never leaves the server)
- A team can never soft-lock itself

## Non-goals (explicitly out of scope)
- Public sign-ups or strangers joining
- Betting or real money
- Copying an existing bingo board or its art
- XP or clue tasks (clues can be stacked before the event and can't be validated). Kill-count tasks ARE allowed since 2026-10-01: only kills reported live by Dink during the event count
- Dice-based movement
- Runémon — that is a separate project altogether, not a mode of runecrawl

## Users & use cases
- **Players** (up to 4 teams of 4): log in via Keycloak, explore the board, get drops, use items (sabotage, shield, dash, skip, keys), follow the other teams.
- **Admin** (the owner): adds users + RSNs and assigns teams, sets up the event and the daily event password, approves manual screenshot uploads, undoes auto-detected drops, fixes team position/state.
- **Discord**: a bot posts key moments and answers `/status`, `/board`, `/team`, `/stats`, `/time` (time left).

## Constraints & context
- Self-hosted in Docker on the owner's server, public but gated behind the owner's **Keycloak** (OIDC). Themed login screen via Keycloakify.
- Users live in our own database, linked to Keycloak by subject ID. The RSN is a separate field set by the admin and **locked while an event is running** (no name changes mid-event).
- Board rules must guarantee there is always a way forward (no soft-locks).
- Desktop only (owner 2026-10-20; phones not a target); English-only UI.
- Play screen (owner 2026-10-20): three columns — teams left, board + hotbar middle, event / task / effects right. Always visible: board, hotbar, current task, team legend, active effects, event details. Other teams show only a rooms-completed count (no time, owner 2026-10-20), never a boss name or anything that hints at their position (fog of war and tracking items must keep their value). Rules on demand.
- One event runs at a time. Max 4 teams of 4 (owner 2026-10-29; was 3).
- Start date: TBD. Real board content: TBD (brainstorm together) — build with placeholders.
