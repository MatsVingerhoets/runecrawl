# Code standards & stack

> The HOW. Conventions every change must follow. Binding, like CLAUDE.md.

## Stack
- **TypeScript everywhere**, npm workspaces monorepo:
  - `client/` — React + Vite; **PixiJS** for the board
  - `server/` — Fastify + WebSockets (`@fastify/websocket`)
  - `shared/` — types and pure game logic shared by both (the server is the only one that *decides*)
- **Postgres + Drizzle** (schema + migrations, run on server startup), via DATABASE_* env vars only
- **Auth:** Keycloak OIDC; server verifies JWTs (JWKS) on every request/WS connection; admin = Keycloak role
- **Themed login:** Keycloakify
- **Tests:** Vitest (unit + API), Playwright (end-to-end); run in **GitHub Actions** (`.github/workflows/ci.yml`)
- **Art:** CC0 pixel-art dungeon tileset + OSRS wiki item/boss images + code-drawn effects (fog, glows, tokens)
- **Game data:** the Old School RuneScape Wiki (https://oldschool.runescape.wiki/) is the only source for monster names, drop tables and exact item names. Never guess a drop: open the monster page, copy the item name exactly as written (that is what Dink reports).

## Conventions
- **Server-authoritative:** the client only sends intents ("move north", "use key"). The server validates everything and never sends hidden rooms, chest contents or other secrets to the client.
- **Test-first on game rules:** engine rules are pure functions in `shared/` or `server/src/game/`, written with tests before implementation.
- Server binds `0.0.0.0`, port from `process.env.PORT` (dev default 5173); prints `DAEDALUS_DEV_URL` on startup.
- In production a single container serves the built client and the API on PORT.
- Uploads live under `DAEDALUS_DATA_DIR` (`/data`); never in the repo.
- Config/secrets from env vars (Environment tab); no `.env` files.
- English-only UI. **Desktop-first** (owner 2026-10-03: "stop doing extra work for phones, it needs to work on desktop and maybe barely tablets"): design, build and verify at 1280 px; a tablet width (~1024 px) may get a glance; no phone-specific layouts, assets or captures unless the owner asks.
- Commits: short imperative subject; tickets + .daedalus docs updated in the same commit.

## Definition of done
- `npm run lint` and `npm test` pass locally and in CI; Docker build succeeds
- New game rules have tests
- UI changes verified with `daedalus-browse shot` + `console`
- Ticket ticked/moved, FEATURES.md + PROGRESS.md updated
