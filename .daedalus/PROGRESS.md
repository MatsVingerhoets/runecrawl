# Progress & handoff

> The NOW. This is how work survives a new chat, a /compact, or a /clear.
> Keep it current as you work, and ALWAYS refresh it before ending a turn or when context runs low.

## Current focus
Next ticket: `database-schema-migrations` (then `game-engine-core`, which can run in parallel since it's pure logic).

## Done recently
- Planning conversation distilled into PROJECT / FEATURES / STANDARDS / DECISIONS; Step 1 tickets created.
- `scaffold-monorepo` done: npm workspaces (shared/server/client), Fastify + Vite middleware on one port in dev, static serving in prod, `/api/health`, Vitest, ESLint + typecheck, multi-stage Dockerfile. Dev command registered (`npm run dev`).

## In progress / where we left off
- Nothing half-done.

## Next steps
1. `database-schema-migrations`: add drizzle-orm + postgres driver, schema, migrations on boot, DB check in `/api/health`.
2. `game-engine-core`: test-first engine + placeholder board + soft-lock validator.
3. `keycloak-auth`: needs the user's Keycloak env vars (see open questions).

## Open questions / blockers
- Keycloak: confidential client (secret server-side, session cookie), groups `runecrawl-players` / `runecrawl-admins` via `groups` claim + audience mapper. Waiting for `KEYCLOAK_URL`, `KEYCLOAK_REALM`, `KEYCLOAK_CLIENT_ID`, `KEYCLOAK_CLIENT_SECRET` (dev). Open: auto-create user record on first login of a `runecrawl-players` member (admin then only sets RSN + team)?
- Discord bot token / app ID / guild ID — needed before `discord-bot`.
- Event start date; real board content (brainstorm later — placeholders for now).
- Which Discord commands (if any) are admin-only.
- Environment note: install with `npm_config_cache=$PWD/.npm-cache` — `/tmp` is only 256 MB.
