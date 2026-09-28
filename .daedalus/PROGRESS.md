# Progress & handoff

> The NOW. This is how work survives a new chat, a /compact, or a /clear.
> Keep it current as you work, and ALWAYS refresh it before ending a turn or when context runs low.

## Current focus
Doing: `board-tileset-32px` — **new direction (owner brief, 2026-09-28): one base room + procedural wear overlays, ToA only.** Base room generated and installed the same day (3 takes, $0.54, balance ≈ $0.74): `art/gen/room_base.png` (76×60 ×2 = the 152×120 cell interior: 44px sandstone face with a carved band, 76px flagstone floor), cropped + de-shadowed from take 3 (recipe in art/PROMPTS.md batch 6). Renderer: `roomBase()` sprite per cell, `backWall(..., withFace=false)` inside the grid so the base room supplies the face, `LABYRINTHS_SHOWN = 1` (CoX/ToB hidden, not removed), `WALL_PROPS = false`, `PROPS = false`; worn patches / tile variants / old overlays skipped when `room_base` exists. Verified: whole ToA, 2× top-left rooms, fogged /preview (visited / known / unknown dims). **Waiting for the owner's verdict on the base room** — nothing else is generated until he approves it. Then: overlays one at a time (`rd_tile__tile_object` cut-outs with `room_base.png` as reference, ~$0.03 each; RD Pro ~$0.18) + the placer (0–1 wall / corner / floor per room, 25% bare, centre 60% clear, no overlapping boxes) — spec in art/PROMPTS.md batch 6. Known gaps: the alcove + corridor still use the old grey-recoloured brick face/floor (plates ticket); the cap strip is the old `wall_h` recolour and may want a sandstone retake later. Earlier history (perspective walls, decor, batch 5 overlays rejected as "water") is in DECISIONS.

Screenshots: `t=$(cat /tmp/runecrawl-dev-token); daedalus-browse shot "/api/dev/login-as/matsvingerhoets?t=$t"`; `/preview` shows a fogged grid + known boss alcove without login. **Frame a region exactly** (dev only, `window.__rc.world` is exposed by PixiBoard): `daedalus-browse eval "(()=>{const w=window.__rc.world;w.scale.set(2.5);w.position.set(-X*2.5,-Y*2.5);return 1})()"` then `daedalus-browse shot` — world coords: ToA grid starts at (48, 96), cells 160×128, plates 1552 apart. Wheel-zoom bursts crash the canvas (white page); if `daedalus-browse` times out, close the tab via CDP: `curl -H 'Host: localhost' http://browser:9222/json/list` → `/json/close/<id>` → `curl -X PUT -H 'Host: localhost' 'http://browser:9222/json/new?about:blank'`.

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
