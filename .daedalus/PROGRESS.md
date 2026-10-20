# Progress & handoff

> The NOW. This is how work survives a new chat, a /compact, or a /clear.
> Keep it current as you work, and ALWAYS refresh it before ending a turn or when context runs low.

## Current focus

### FOCUS 2026-10-20 (latest) — play-screen layout (discovery done, confirmed by the owner)
- **Result:** FEATURES #36 + DECISIONS (three entries, 2026-10-20). Three columns: legend left; board + hotbar middle; event card / task card / active effects right. Latest drops removed; slain count + time per team, no boss names; standing = rooms cleared, then end-boss finish order; Rules scroll from the event card.
- **Done the same day:** frames at 2× (`--frame-k`); desktop only (phone criteria removed from the tickets).
- **Next step:** break #36 into tickets (owner's call), then a **mockup at 1920 × 950** (and 1280) to approve before building. Likely first tickets: layout shell (columns + grid + frames), event card + standing (needs `ends_at` and a standing in the view), legend slain line + medals, drops card removal.
- **Mockup built (awaiting owner verdict):** `/preview?scene=layout` (`client/src/game/LayoutScene.tsx`) from the real pieces, with sample standings and placeholder event facts. New: `EventCard` + `RulesModal` (placeholder text) in `client/src/game/EventCard.tsx`; `ActiveEffectsCard` in `TeamPanel.tsx`; `TeamLegend` `standing` prop (standing order, "n slain · ago", medal); PixiBoard `onShown` so a page can place the legend itself. **The hotbar spans the full width at the bottom**: 10 slots at 3× need ~1230 px, so it can't sit under the board at 1280. CSS `.play3-*` in `styles.css`. The live play screen (App.tsx) is not changed yet.
- **Captures:** `scripts/cdp-cap.mjs` (no cache-disabled network; `DSF=0.67` for 1920 × 950; the board's WebGL comes out blank at that size, a headless limit).
- **Answered (owner):** rules scroll = placeholder text; header stays a thin bar; rooms cleared count across all labyrinths. New idea: first-login wizard → FEATURES #37 (needs its own discovery).

### UPDATE 2026-10-20 (later) — team legend (ticket `team-legend`, done; owner has not reviewed it yet)
- **Done:** name plates removed from the board (they covered the enemy/chest). Every character stands on a ring in its team colour. `client/src/game/TeamLegend.tsx` is a column left of the board (PixiBoard renders `.board-row` = legend + `.pixi-host`). Each row has the character's face, the team name, "you" for your own team (listed first) and "seen …" for sightings. A row is lit while that character is on screen (`visibleTicker` in PixiBoard, every 200 ms) and dimmed otherwise. The portrait crop is `heroPortrait()` / `HeroCharacter.face`. Feet are anchored with `HeroCharacter.cx`, which fixed the gnome child / Bob / Thurgo standing off their ring. On the play screen the legend uses the stone frame (`.game .team-legend`). DECISIONS has both entries.
- **Next:** owner review at https://runecrawl-dev.matsv.me/preview?scene=hotbar (play layout) and https://runecrawl-dev.matsv.me/preview?scene=content&heroes=1. Possible follow-ups: legend at 1920, many teams (10 rows ≈ 440 px, scrolls). Then `anim-03-hero-run` as below.
- **Frames thinner (owner: "borders are extremely thick"):** board / card / legend frames use `--frame-k: 2` (stone pieces at 2×, sides 24 px, was 36). The hotbar keeps `--bar-k: 3` / `BAR_SCALE`. 1× was tried and reads as a beaded line. Awaiting the owner's look at 1920.
- **Tooling:** `scripts/cdp-shot.mjs` hangs on `/preview?scene=hotbar` (at the screenshot step), while `daedalus-browse shot` works there. Use daedalus-browse for the play layout.

### HANDOFF 2026-10-20 — `team-characters-roster` (ticket `.daedalus/tickets/team-characters-roster.md`, status doing)

**Current focus:** the 10 OSRS team characters are approved and on the board; what's left is movement (facing + walking between rooms) and closing the ticket.

**Just completed (all committed, last commit 97885844):**
- **All 10 characters approved by the owner:** Wise Old Man, Nieve, Bob the Cat, Durial321, Duradel, Thurgo, Gnome child, King Roald, Awowogei, **Sir Amik Varze** (replaced Hans 2026-10-19 — owner: "generic guy"; Hans takes kept in art/gen/candidates, PROMPTS 49–50). Review page: `client/public/art/heroes/index.html` (ROSTER + Together panel). Every RD send is logged in `art/PROMPTS.md` batch 21 (rows 1–56).
- **Game integration:** final sheets copied to `art/gen/heroes/<id>_{idle,walk}.png` (4 × 2 sheets of 64-px frames) → own atlas `client/public/tiles/heroes-64.{png,json}` from `art/heroes-manifest.json` (second pass in `scripts/build-atlas.mjs`, run by `npm run art:build`; main atlas untouched, it is at 4096 px). `client/src/game/art.ts`: `HERO_ROSTER` (id, name, feet, head, faces, idleFps), `HERO_FRAME`, `HERO_WALK_FPS`, `heroFrames(id, 'idle'|'walk')`, `assignHeroes(teamIds)` (hash-ordered, distinct until all 10 used, stable per team set); stand-in `heroFor` only when the hero atlas is missing. `client/src/game/PixiBoard.tsx` tokens = AnimatedSprite idle loop on the clock, anchor at the feet row, name plate over `head`. Test: `client/src/game/heroes.test.ts` (5 tests). Full suite 681 green, lint + typecheck clean (also fixed dead code in `scripts/hero-pad64.mjs` that failed lint/CI).
- **Preview scenes** (`client/src/game/HeroScene.tsx`, wired in `client/src/App.tsx`): `/preview?scene=heroes` = real board, 10 rooms (5 × 2), each team idling in its character's room, plate = character name; `/preview?scene=heroes-walk` = 2D-canvas walk strip on the floor tile, walkers pace and mirror by direction. One canvas per page on purpose: the headless capture browser stops painting the WebGL board next to a second canvas.

**Where we left off:** the owner has the two preview links and has not yet commented on them. Nothing half-done in code; working tree has only untracked scratch (`server/.tmp/`, two Duradel candidate PNGs).

**Next steps:**
1. Owner feedback on `/preview?scene=heroes` and `scene=heroes-walk` (facing of each walk — `faces` in `HERO_ROSTER`).
2. Movement on the board (ticket `anim-03-hero-run`): mirror the token by move direction (`scale.x = dir === faces ? 1 : -1`, keep last facing on north/south) and play `heroFrames(id,'walk')` at `HERO_WALK_FPS` while a token travels between rooms.
3. Close the ticket's last acceptance item: capture at 1920 × 950 (headless times out at 1920 — try `scripts/cdp-shot.mjs` with polling, or ask the owner to check), then set the ticket to done + FEATURES/DECISIONS notes.
4. Pending later: ticket `room-ambient-light`.

**Open questions / blockers:**
- Headless browser: 1920-wide captures time out; tabs freeze after many loads → close them via CDP `http://<getent ahosts browser>:9222/json/list` + `/json/close/<id>`.
- RD balance ≈ $9.27 after the Amik animations (owner topped up to $10.45). Rules: estimate first, owner OKs prompts; never hand-redraw faces (memory `never-edit-rd-sprites`); never ask RD to keep a circlet/crown "on his head" (drew a halo).

**Recipe per character (for any future character):** still `rd_pro__default` 48 × 48 with refs (WOM/Nieve/Durial321 stills + `/tmp/ref_room.png`), framed by the OSRS wiki render box-scaled to 44 px as `input_image` (strength 0.75–0.85; enlarge the head with `scripts/hero-bighead-frame.mjs` if realistic proportions) → `scripts/hero-pad64.mjs` (`STRICT=1` for white subjects) → idle/walk `rd_advanced_animation__*` 64 × 64 8 frames ($0.14 each) → cleanup scripts (`hero-crown-stamp`, `hero-head-stamp`, `hero-block-copy`, `hero-bob`, `hero-row-carve`, `hero-detached-clear` TEAL/PURPLE, `hero-halo-clear`) → roster page → `art/gen/heroes/` + `art/heroes-manifest.json` + `HERO_ROSTER` → `npm run art:build`.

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
- **2026-10-20: see the HANDOFF block at the top** — `team-characters-roster`: all 10 approved + on the board + preview scenes; next: owner feedback, then `anim-03-hero-run`. Entries below are older.
- **2026-10-11: see the HANDOFF block at the top** — `crypt-01…03` done; next: room-types foundation or crypt-06 art (owner's pick). Entries below are older and may be stale.
- **item-icons-01 (doing, 2026-10-03): pass 4 built and committed (`f43065e`), waiting for the owner's verdict** — see the NOW block above for the exact next step. Tooling for the loop: `scripts/icon-kit.mjs` (authoring, letter map K), `scripts/kit-palette.mjs` (`ITEM_ROWS`), `scripts/content-check.mjs --icon`, `scripts/sprite-scale.mjs`, `scripts/icon-row.mjs`, `scripts/design-index.mjs`; icon map `client/src/game/itemIcon.ts` (+ fallback test). Prompt log: `art/PROMPTS.md` batch 12 (pass-3 table, rows 13–31, pass-4 table). Headless-browser notes: tabs freeze after timeouts — close via CDP (`curl http://172.23.0.3:9222/json/list` → `/json/close/<id>`), retry if the sidecar restarts, and check `ls -t /tmp/daedalus-browse/*.png | head -1` before cropping.
- **Fog of war 5 (doing, 2026-09-29): integration verified, waiting on the owner's sign-off.** Checked on `/` with the seeded event (dev `login-as` route; moves via the admin state endpoint so updates arrive as real WS nudges): mist retreat / close and veil fade trigger from real updates, reveal-all shows every room with no veil, 58 fps canvas, ~9 ms per mist redraw. Evidence table (15 criteria) in `art/FOG-OF-WAR.md`, captures `/art/fog-live-settled|retreat|close|reveal.png`, layering table in `art/ROOM-KIT.md`, `cloudPuffCut` moved into `FOG`, reveal-all test (119 tests). The owner's dev team state was restored after testing (visited Entrance + Giant rats, current `sewers-1-0`); 4 `team.state.fix` rows were added to `admin_log`. **Next:** the owner judges the `FOG` values, in particular `veilOpacity` 0.65 (the neighbour's enemy sprite + label stay readable, criterion 4) → record the agreed values, close the ticket and the fog epic.
- Fog of war v3 (tickets 03 + 04 done, owner-approved): `fogField()` + `fogMist.ts` (CPU mist, 4 px, 12 fps), transitions in `PixiBoard.tsx`; `/preview?scene=fog-a|c|d|b`.
- **Fog of war 6 done (2026-09-29, owner): REVEALED rooms** — shown but not entered and not next to you → darker veil (`FOG.revealedOpacity` 0.82), no mist; the mist only covers unknown positions. `veilAlpha()` / `veilPieces()` in `fog.ts`, per-room veil tweens in `PixiBoard.tsx`. Capture `/art/fog-revealed.png`. **Fog epic closed (2026-09-29):** the owner approved the mist; values recorded in `art/FOG-OF-WAR.md` (Agreed values), fog-of-war-05 done. Note: the headless browser tab froze once (16:00) and would not navigate; closing the tab over CDP (`/json/close/<id>`) fixed it and it did not reproduce.
- **Fog fix (2026-09-29, owner):** rooms behind a wall no longer count as next to you (ADJACENT needs a corridor); veil darkening is a persistent per-room tween (`scene.fog.veils`, `veilChangeMs` 700) that never jumps on redraws or quick moves. 125 tests. The owner's dev team state was restored after testing.
- **Fog (2026-09-29, owner):** content sprites and the label fade out of rooms that leave view (REVEALED) and back in when next to you again. The text board's "Known rooms" list follows the same rule (`TextBoard.tsx` `inView`). 126 tests.
- **Dev free move (2026-09-29, owner):** the "free move" checkbox in the top bar (admin + dev only) lets you walk through any passage without doing the task, holding the key or following one-way arrows (`server/src/dev/freeMove.ts` + test, `POST /api/dev/move`, `withFreeMoves` in `App.tsx`). Walls still block, and doors stay locked for the real game. 122 tests.
- Atlas cache-bust (2026-09-29): `meta.image` is `runecrawl-32.png?v=<sha1>` so a stale cached sheet can never pair with repacked rects (owner saw chests/skeletons in the fog edge after a repack).
- Dev hook: `window.__rc = { world, layer, app, fog }` on `/preview` (captures: stop `app.ticker`, call `mist.update(clock, mix)` to pin a transition frame).

## Next steps
- **First: the HANDOFF block at the top (owner feedback on the hero previews, then `anim-03-hero-run`).** The list below is older.
- **First: room-types-01/02/03 (or crypt-06 art, owner's pick), then `crypt-04` → `crypt-05`, `crypt-06` art (RD cost first). Details in the HANDOFF block.** The older list below predates it.
0. Owner verdict on `item-icons-01` pass 4 + cloak pass 5 and on `hud-05` (bigger board, HUD row + team panel at board width) → close the icons ticket (ticket file + `FEATURES.md`) or one more pass on the named icons / layout tuning.
0b. `anim-01-chest-open` (chest item animation in the HUD, after the icons).
0c. Owner decisions still open: `boss-reward-03-placement-badge` form (owner's pick before drawing), room-types track order (`room-types-01-kinds-and-view` unblocks mimic chests), `sys-09` kill path.
1. item modal (`item-modal-00…05`), then the rest of the core plumbing (`sys-08`, `sys-09`, `sys-10`).
3. Owner-paced, not started: `anim-03-hero-run`, `boss-anim-01-warden-idle-upper-body`; owner sign-off on `boss-kit-06` still open.
4. Later: `manual-upload-approval`; enemy sprites still need the owner's OSRS monster-per-room list (content-kit-06/07). Offered, not requested: fix the admin page's horizontal scroll at 390 px (Players / drops tables + select).
- Note: headless browser tab freezes after reloads — `timeout 20 node /tmp/tabs.mjs close` (lost on restart: close via CDP `/json/close/<id>`).

## Open questions / blockers
- 2026-10-20: none blocking; RD balance ≈ $9.27. 1920 × 950 captures time out in the headless browser.
- Later the owner picks the crypt tasks (`crypt.taskPool`). `crypt-04/05` are blocked by the room-types tickets.
- item-icons-01 / hud-05: none — blocked only on the owner's verdict on pass 4, the cloak copy and the wider HUD row. RD credits were not spent in pass 4 (all icons are authored grids); balance ≈ USD 8.41 at the last check.
- **Desktop-first (owner 2026-10-03):** no more phone work or 390-px captures — verify at 1280 px, glance at ~1024 px for tablets at most. The existing phone CSS stays but is frozen.
- Keycloak (see DECISIONS): BFF — confidential client + PKCE, DB-backed 30-day session cookie decoupled from Keycloak SSO. **Done: realm `osrs` on keycloak.matsv.me, confidential client `runecrawl` with PKCE S256, client roles `admin` + `user` (player), group `runecrawl-players` → `user`; all four `KEYCLOAK_*` env vars present in dev and verified (discovery 200, secret accepted).** Staging/prod: add their redirect + post-logout URIs to the same client and set the env vars per tier. Open: auto-create user record on first login of a `player` (admin then only sets RSN + team)? Later option: Discord login via a Keycloak Discord IdP extension (ClashbotApp fork supports KC 26).
- Discord bot token / app ID / guild ID — needed before `discord-bot`.
- Event start date; real board content (brainstorm later — placeholders for now). **Also gates content-kit-06/07: which OSRS boss/monster stands in each task room decides the enemy sprites.**
- Which Discord commands (if any) are admin-only.
- Owner's Keycloak is 26.3.3: `PKCE Method` lives on the client Settings tab; `Assign role` is a dropdown (`Client roles` / `Realm roles`).
- Environment note: install with `npm_config_cache=$PWD/.npm-cache` — `/tmp` is only 256 MB.
