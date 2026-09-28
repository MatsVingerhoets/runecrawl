# Progress & handoff

> The NOW. This is how work survives a new chat, a /compact, or a /clear.
> Keep it current as you work, and ALWAYS refresh it before ending a turn or when context runs low.

## Current focus
**Room-kit epic — complete through ticket 12** (owner, 2026-09-28; spec `art/ROOM-KIT.md`; tickets `room-kit-00…13` + `corridor-kit-00…05`, all done except room-kit-12 (doing: mechanism done + tested, chrome screenshot pending) and room-kit-13 (cleanup of old tiles, todo)). Kit: floor ×3, top/side/bottom strips, corners, doors, corridors + transitions, 77 wear pieces over three levels, `roomKit.ts` (`roomParts`, `corridorParts`, `overlayParts`, `contentParts`, `CONTENT_SLOT` 32×32 at (64,52)), `mazeLayout.ts` (pure cells + corridors), renderer = sprite loop. 96 tests green. Balance $9.49.

**Content epic in progress (2026-09-28): Egyptian Tomb Content Asset Integration — tickets `content-kit-01…12`.** The owner asked whether the content-slot art is final; it is not (pre-kit stand-ins), so all room content gets a controlled pipeline with the room kit as strict reference. **content-kit-01 done:** `art/CONTENT-KIT.md` (projection/lighting/scale, ×2 density, palette table = kit + wood/bronze/bone/accent rows, prohibited colours, outline `#2c1f10`, anchor = bottom-centre footprint, naming `content_/enemy_/reward_/ui_marker_`, RD recipe, comparison rules) + `scripts/content-check.mjs` (pass/fail on lum 20–150, ≤12/16 colours, ≥80 % on palette, warm-only, sat ≤ 0.7, mean 60–110; kit parts pass, old stand-ins fail). room-kit-12 closed. Order: 1 spec `art/CONTENT-KIT.md` → 2 entrance → 3 chest → 4 placement/scale rules → 5 key → 6 enemy prototype (skeleton or giant rat) → 9 label UI → 10 content renderer → 7 enemy set (giant rat, cave slime, hill giant, zombie, moss giant, skeleton, ghoul — the ToA tasks) → 8 variants → 11 integration scene → 12 naming/atlas. Process per category: one prototype → in a real room → compare → revise → approve → variants. **Next: content-kit-02 entrance** — one RD Pro take (~$0.18, estimate first) at ~20×16 authored on the spec palette with a kit room crop as reference, `remove_bg`, `content-check`, then into the start room on `/preview` (1×, 2×) for the owner's verdict. Rules learned: structured pieces need `rd_pro__topdown` ($0.18) with `input_palette` + reference; `rd_tile__single_tile` only for textures (`tile_x/tile_y` → 502, not charged); `rd_tile__tile_object` only for small objects. Screenshot recipe: `daedalus-browse shot /preview`, then `eval "window.__rc.world.scale.set(2); window.__rc.world.position.set(-200,-80)"` + `shot`; sheets via `npx tsx scripts/room-kit-sheet.ts`.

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
