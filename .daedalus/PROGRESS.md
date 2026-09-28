# Progress & handoff

> The NOW. This is how work survives a new chat, a /compact, or a /clear.
> Keep it current as you work, and ALWAYS refresh it before ending a turn or when context runs low.

## Current focus
Doing: `board-tileset-32px` — **clean start (owner, 2026-09-28): one complete base room image per cell, nothing else code-drawn.** Round 1 of the brief (light 76×60 interior + old caps/arches) was rejected: too light for a dungeon, and the owner wants the old iterations gone. Done the same day: `PixiBoard.tsx` rewritten (~330 lines: plate, `roomBase()` sprite per cell dimmed by fog, label, `?`, door-key text + one-way arrows, flat alcove/corridor, frames, tokens; `LABYRINTHS_SHOWN = 1`), dark base room generated (take 4, 80×64 → the whole 160×128 cell, $0.18, balance ≈ $0.56) and installed as `art/gen/room_base.png`; 6× preview at `client/public/art/room-dark-x6.png` (dev URL `/art/room-dark-x6.png`). Verified: whole ToA board, 2× top-left crop, fogged /preview; lint + 72 tests green. **Waiting for the owner's verdict on the dark room** (it has an unrequested doorway notch in the front wall, and adjacent rooms show a double wall). Nothing else is generated until he approves. Then: wear overlays one at a time + the placer (spec: art/PROMPTS.md batch 6), doorway overlays for open edges, alcove/corridor art (plates ticket). Cell anatomy constants (FLOOR_TOP 64, FLOOR_BOTTOM 110, FLOOR_LEFT/RIGHT 16) are measured on the dark room — re-measure if the room changes. Old tiles/props stay in `art/gen/` + atlas, unused. Earlier history (perspective walls, decor, batch 5 overlays) is in DECISIONS.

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
