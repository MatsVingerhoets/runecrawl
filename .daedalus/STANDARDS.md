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
- English-only UI. **Desktop-first** (owner 2026-10-03: "stop doing extra work for phones, it needs to work on desktop and maybe barely tablets"): design, build and verify at 1280 px; no phone-specific layouts, assets or captures (owner 2026-10-20: "phone is not important, this is only for desktop"). Also check the owner's 1920 × 950 screen.
- Commits: short imperative subject; tickets + .daedalus docs updated in the same commit.

## Sprite authoring (kit pieces) — owner 2026-10-14, "how can we make it so you are not drawing blind?"
Hand-made kit sprites (walls, doorways, corridor pieces, anything that must sit flush with the room kit) are NOT produced by
sampling, scaling or splicing other images in code. They are authored as **text pixel maps** and pass mechanical checks:
1. **Text maps.** `art/maps/<name>.pix`: one character per pixel from `art/maps/palette.txt` ('.' = transparent), a `size:` line and
   `same:` checks in the header. `node scripts/pixmap.mjs build` renders them to `art/gen/` (part of `npm run art:build`). The map
   is the source of truth; read it row by row before building — a streak, a broken outline or a floating block is visible in the text.
2. **Block library, not the render.** `art/maps/lib/` holds existing kit sprites as text (`pixmap.mjs from <name>`). New pieces are
   built by copying whole blocks / edges / rows from it (the kit's own language: lit top row, lit ledge, joints as shade|dark|lit
   columns and rows, base line at the last row) — never by stretching or resampling.
3. **Mechanical checks before any capture.** The build fails on a character outside the palette, a wrong size, or a `same:` region that
   is not pixel-identical to its reference (e.g. a pillar's columns = the corridor band's columns). `scripts/pixmap.test.ts` runs the
   checks in CI. A failing check means redo the map, not patch the PNG.
4. **Look at 8× with a grid first.** `/sprite-view.html?sprites=<new>,<neighbour>,…&zoom=8` (capture it with `scripts/cdp-shot.mjs`)
   shows the piece beside the sprites it must match, with rulers. Judge that capture — every block outlined, flat readable faces, no
   streaks, edges continuing the neighbour pixel for pixel — THEN the in-room capture at 1× and 4×.
5. **Whole piece, one round.** If a check or the 8× view fails, the whole map is redone from its spec. No single-spot patches.
Retro Diffusion output stays as it is (memory: never edit RD sprites); these rules are for pieces WE draw.

## Definition of done
- `npm run lint` and `npm test` pass locally and in CI; Docker build succeeds
- New game rules have tests
- UI changes verified with `daedalus-browse shot` + `console`
- Ticket ticked/moved, FEATURES.md + PROGRESS.md updated
