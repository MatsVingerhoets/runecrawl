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
- Keycloak (researched 2026-09-26, see DECISIONS): BFF — confidential client + PKCE, DB-backed 30-day session cookie decoupled from Keycloak SSO; groups `runecrawl-players`/`runecrawl-admins` with client roles `player`/`admin` mapped on them (no extra mappers needed). **Decided: dedicated friends realm (name = owner's choice, e.g. `friends`; `KEYCLOAK_REALM` holds it)** (see DECISIONS). Owner to create the realm + confidential client `runecrawl` (PKCE S256, redirect URIs `<tier-url>/api/auth/callback`), client roles `admin`/`player`, then add `KEYCLOAK_URL`, `KEYCLOAK_REALM`, `KEYCLOAK_CLIENT_ID`, `KEYCLOAK_CLIENT_SECRET` in the Environment tab (dev). Open: auto-create user record on first login of a `player` (admin then only sets RSN + team)? Later option: Discord login via a Keycloak Discord IdP extension (ClashbotApp fork supports KC 26).
- Discord bot token / app ID / guild ID — needed before `discord-bot`.
- Event start date; real board content (brainstorm later — placeholders for now).
- Which Discord commands (if any) are admin-only.
- Owner's Keycloak is 26.3.3: `PKCE Method` lives on the client Settings tab; `Assign role` is a dropdown (`Client roles` / `Realm roles`).
- Environment note: install with `npm_config_cache=$PWD/.npm-cache` — `/tmp` is only 256 MB.
