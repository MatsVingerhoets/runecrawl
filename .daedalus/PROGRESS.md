# Progress & handoff

> The NOW. This is how work survives a new chat, a /compact, or a /clear.
> Keep it current as you work, and ALWAYS refresh it before ending a turn or when context runs low.

## Current focus
Doing: `board-tileset-32px` — pipeline done; floor + wall generated (MCP, balance ≈ $4.51). Owner found the first result too flat → **3/4 perspective prototype done** (wall faces + shadows, arches, dark floor ramp, drop shadows; code-drawn faces for now). Owner approved steps 1–3 and they are generated + installed (2026-09-27, ≈ $3.00 spent, balance ≈ $1.71): half-size floor/wall/wall-face (scale 2), RD Pro top-down props (doors, chests, mimic, stairs, gravestone, prize chest) and 14 decor props placed 1–3 per visited room. Puddle + crack decor came out wrong (kept in candidates). Owner asked for a self-review of clipping → fixed (2026-09-27): decor away from wall columns/arches, smooth cap + derived brick face (FACE 24), vertical doorways 80px, passages floor-dark. Verified zoomed preview, alcove, prize chest, phone width. Owner's round 2 (2026-09-28): grey 32px squares in rooms/on walls were the decor picker indexing its pool with a negative number (signed `>>` on a full 32-bit FNV hash → stand-in floor tile) — fixed with `>>>`; the 0x72 monster stand-ins in task cells and the demon in the boss alcove are removed for good (open task cell = decor + label only). The black openings in walls are the doorways (code-drawn until `arch_h` exists). **Next: owner's verdict; then `arch_h` tile, batch 3 markers (~$0.40), and the plates ticket.** Next on his OK: regenerate floor/wall/face at half size with `scale: 2` (chunkier, ≈ $0.15), then batch 2 props in `rd_pro__topdown` (3/4 view). Prompts + workflow in `art/PROMPTS.md` (batch 1 structure, batch 2 props, batch 3 markers/items); files go in `art/gen/`, then `npm run art:build`, then check the dev URL and commit `art/gen` + the rebuilt atlas. Tile names missing from the atlas keep their 0x72 stand-in. Remaining criteria: the structural + marker sets generated, screenshot of the three themes approved, then delete the 0x72/Kenney sheets and the stand-in mapping.

Screenshots: `t=$(cat /tmp/runecrawl-dev-token); daedalus-browse shot "/api/dev/login-as/matsvingerhoets?t=$t"`; `/preview` shows a fogged grid + known boss alcove without login.

## Done recently
- `board-32px-foundation` done (2026-09-27): 32px renderer, themed plates, alcoves, Tiny5 fonts, fog states, gravestones. `board-tileset-32px` pipeline done the same day.
- `live-board-pixi` done: PixiJS board with Kenney CC0 tileset, fog (unknown rooms absent, adjacent dimmed with ?), corridors, doors with key labels, one-way arrows, chest/boss/start icons, team tokens, click-to-move, pan/zoom/pinch; dev-only `/preview`. Owner to try pinch on a phone.
- `admin-panel` done: `/admin` (event create/start/finish + dates, daily passwords, teams + members with limits, RSN editing with lock, undo drops, fix team position/state, full board room list), all logged to `admin_log`. 63 tests green. Owner can now run an event without DB poking; the dev seed remains a convenience.
- `chests-keys-doors` + `team-inventory` done: open-chest (race rule via unique `chest_openings` row), use-key, per-team door state, inventory + buttons on the text board. 56 tests green.
- 2026-09-27: **real end-to-end drop confirmed** — owner killed giant rats with Dink for Discord (Min Loot Value 0) and the Rat tunnels counter advanced live. Placeholder board drop names verified against the OSRS Wiki.
- `drop-tasks-dink` done: `POST /api/dink/:token` (JSON or multipart `payload_json` + discarded screenshot), per-player token + RSN match, event window check, `applyDrop` → `team_state`, `drops` rows, WS nudge; "Dink setup" panel shows the personal URL. Owner's RSN set to TheMatss. 53 tests green.
- `fog-of-war` done: per-team view (`shared/src/game/view.ts`), `server/src/game/{service,routes}.ts`, WS hub + nudges (`server/src/ws.ts`), client text board with live refresh (`client/src/game/`). Schema regenerated (team_state jsonb, chest_openings; inventory_items dropped) → dev DB was reset: **owner must log in again**, then run `npm run seed:dev -w server` to get a running event + team.
- `game-engine-core` done: pure engine + soft-lock validator in `shared/src/game/` (15 tests), placeholder 3-labyrinth board in `server/src/game/boards/placeholder.ts` (validates). 39 tests green.
- `keycloak-auth` done: BFF login via `openid-client` (`server/src/auth/`), DB sessions + httpOnly cookie, `requireUser`/`requireAdmin`, `/api/ws` cookie+Origin auth (`server/src/ws.ts`), `/api/auth/me` returns `{ me }`, login/logout/not-invited UI. Owner logged in for real on the dev URL. Dev script excludes `client/node_modules/**` (Vite temp file restart loop).
- `database-schema-migrations` done: Drizzle schema in `server/src/db/schema.ts` (users, sessions, events, event_passwords, teams, team_members, team_state, drops, uploads, inventory_items), SQL migrations in `server/drizzle/` (regenerate with `npm run db:generate -w server` after schema edits), run on boot via `initDb()`; `/api/health` reports `db: ok|unavailable|not-configured` (503 when unavailable). RSN lock rule (`users/rsn.ts`) + DB integration test that self-skips without DATABASE_* (CI).
- Planning conversation distilled into PROJECT / FEATURES / STANDARDS / DECISIONS; Step 1 tickets created.
- `scaffold-monorepo` done: npm workspaces (shared/server/client), Fastify + Vite middleware on one port in dev, static serving in prod, `/api/health`, Vitest, ESLint + typecheck, multi-stage Dockerfile. Dev command registered (`npm run dev`).

## In progress / where we left off
- Nothing half-done.

## Next steps
1. **Board visuals discussion (2026-09-27, in progress, no code yet):** proposed painted backdrop + modular cell kit + AI task vignettes/markers/tokens; tools Retro Diffusion / PixelLab + Aseprite + one Lospec palette; start with one "golden cell". Waiting on owner's answers: perspective, per-cell monster art, grid themes/raids, 64px cells, phone layout, tool/budget/API key, animation. Then write style guide + asset tickets.
2. `manual-upload-approval`.
- Note: headless browser lost WebGL on 2026-09-27 (blank /preview shot) — check before next UI verification.

## Open questions / blockers
- Keycloak (see DECISIONS): BFF — confidential client + PKCE, DB-backed 30-day session cookie decoupled from Keycloak SSO. **Done: realm `osrs` on keycloak.matsv.me, confidential client `runecrawl` with PKCE S256, client roles `admin` + `user` (player), group `runecrawl-players` → `user`; all four `KEYCLOAK_*` env vars present in dev and verified (discovery 200, secret accepted).** Staging/prod: add their redirect + post-logout URIs to the same client and set the env vars per tier. Open: auto-create user record on first login of a `player` (admin then only sets RSN + team)? Later option: Discord login via a Keycloak Discord IdP extension (ClashbotApp fork supports KC 26).
- Discord bot token / app ID / guild ID — needed before `discord-bot`.
- Event start date; real board content (brainstorm later — placeholders for now).
- Which Discord commands (if any) are admin-only.
- Owner's Keycloak is 26.3.3: `PKCE Method` lives on the client Settings tab; `Assign role` is a dropdown (`Client roles` / `Realm roles`).
- Environment note: install with `npm_config_cache=$PWD/.npm-cache` — `/tmp` is only 256 MB.
