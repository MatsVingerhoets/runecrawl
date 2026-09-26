# Project: runecrawl

> Source of truth for WHY this project exists. Daedalus reads this at the start of every session.

## One-line summary
A live, pixel-art dungeon-crawl bingo for Old School RuneScape: up to 4 teams of 3 friends explore fog-covered labyrinths one room at a time over ~2 weeks, where every room is an in-game drop they must obtain.

## Vision
Teams explore original, fog-covered labyrinths one room at a time; each room is a drop task. RuneLite (Dink webhook) detects drops automatically and moves the game forward. Chests, keys, locked doors, warps, random events and light sabotage make every route a choice. Everyone sees every team's token on a shared live board, and a Discord bot keeps everyone up to date.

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
- Kill count, XP or clue tasks (for now — clues/KC can be stacked before the event and can't be validated)
- Dice-based movement
- Runémon — that is a separate project altogether, not a mode of runecrawl

## Users & use cases
- **Players** (up to 4 teams of 3): log in via Keycloak, explore the board, get drops, use items (sabotage, shield, dash, skip, keys), follow the other teams.
- **Admin** (the owner): adds users + RSNs and assigns teams, sets up the event and the daily event password, approves manual screenshot uploads, undoes auto-detected drops, fixes team position/state.
- **Discord**: a bot posts key moments and answers `/status`, `/board`, `/team`, `/stats`, `/time` (time left).

## Constraints & context
- Self-hosted in Docker on the owner's server, public but gated behind the owner's **Keycloak** (OIDC). Themed login screen via Keycloakify.
- Users live in our own database, linked to Keycloak by subject ID. The RSN is a separate field set by the admin and **locked while an event is running** (no name changes mid-event).
- Board rules must guarantee there is always a way forward (no soft-locks).
- Mobile-friendly board; English-only UI.
- One event runs at a time. Max 4 teams of 3.
- Start date: TBD. Real board content: TBD (brainstorm together) — build with placeholders.
