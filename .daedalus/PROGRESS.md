# Progress & handoff

> The NOW. This is how work survives a new chat, a /compact, or a /clear.
> Keep it current as you work, and ALWAYS refresh it before ending a turn or when context runs low.

## Current focus
Doing: **room-kit epic** (owner, 2026-09-28: "Modular Egyptian Maze Room System", tickets `room-kit-00` … `room-kit-13`, spec `art/ROOM-KIT.md`). Rooms are assembled from parts (floor + 4 walls + 4 corners + door pieces + ≤3 wear overlays) on a **160×160 cell** (80×80 authored, ×2; top band 32px, other walls 16px, doorway 48px); batch 6's painted rooms are superseded (takes kept in `art/gen/candidates/`). Done today: Ticket 0 spec written (done); Ticket 1 `floor_base_01.png` generated with `rd_tile__single_tile` 64×64 + `input_palette` of the spec colours (take 2, seed 11, $0.03; take 1 was too light → candidate), installed, then darkened ×0.7 on the owner's "a bit darker" (mean lum 123 → 84; six kit colours now `#755c3a #6b512e #604828 #553e23 #453118 #362615`), atlas rebuilt, `PixiBoard.tsx` now draws `roomCell()` = floor sprite at (16,32) under flat placeholder wall bands (`WALL_PLACEHOLDER`), CH = 160; lint + 72 tests green; `/preview` screenshot checked; 6× preview at `client/public/art/kit-floor-x6.png` (dev URL `/art/kit-floor-x6.png`). **Ticket 1 is `doing`, waiting for the owner's approval of the floor** (its last criterion). Balance $10.14 (owner topped up). Next in order: ticket 2 floor variants (`rd_tile__tile_variation` from the floor, ask before the batch), ticket 3 top wall strip 64×16 (`rd_tile__single_tile`? it is 16–64px; or `rd_pro__topdown` 64×16 with the floor as reference, $0.18) with the same `input_palette`, then sides, bottom, corners, doors, then the assembler (ticket 8). RD quirk: `tile_x/tile_y` on `rd_tile__single_tile` → 502 `inference_failed` (not charged); the style tiles by itself. Screenshot recipe: `daedalus-browse shot /preview`; 2× crop via `daedalus-browse eval "window.__rc.world.scale.set(2); window.__rc.world.position.set(-700,-380)"` then shot.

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
