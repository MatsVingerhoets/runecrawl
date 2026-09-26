# Decision log

> Append-only, newest first. Every non-obvious decision + the reason, so it is never re-litigated.
- 2026-09-26 — npm cache lives in the gitignored `.npm-cache/` in the repo — `/tmp` is a 256 MB tmpfs and fills up during installs.
> Format: YYYY-MM-DD — decision — why.
- 2026-09-26 — Keycloak client is **confidential** (Client authentication on): the server does the OIDC code flow at `/api/auth/login` + `/api/auth/callback`, keeps tokens and the secret server-side, and gives the browser an httpOnly session cookie (also authenticates the WS). Chosen over a public PKCE client: tokens never reach the browser, simpler client, same-origin server makes it cheap.
- 2026-09-26 — Access via Keycloak **groups**, not client roles: `runecrawl-players` may use the app, `runecrawl-admins` are admins; delivered in a `groups` claim (Group Membership mapper, full path off) plus an Audience mapper; Authorization off. The server enforces group membership on every request/WS; a Keycloak-side deny flow is optional — the user wants these users limited to this app, and the server check is what actually protects the API.

- 2026-09-26 — Dev: a single Fastify process on 5173 serves the API and mounts Vite in middleware mode — one published port in dev; same origin for API/WS in every tier.
- 2026-09-26 — Manual screenshot uploads need admin approval before the team can continue; the **daily event password** must be visible in the in-game chat — image metadata is unreliable/editable, the password proves the drop happened during the event.
- 2026-09-26 — Auto-detected (Dink) drops count immediately; admin can undo — minimal admin work, Dink posts in real time.
- 2026-09-26 — Detection source is the Dink webhook — standard RuneLite plugin, real-time.
- 2026-09-26 — Users live in our DB linked to Keycloak by subject ID; RSN is a separate admin-set field, locked while an event runs — Keycloak lowercases usernames, RSNs can contain spaces/-/_, and name changes mid-event would break matching.
- 2026-09-26 — Discord: a bot with commands (`/status`, `/board`, `/team`, `/stats`, `/time`), not just a webhook.
- 2026-09-26 — No soft-locks is a hard rule for both engine and board design (e.g. a locked door is never the only route unless a key is guaranteed reachable).
- 2026-09-26 — Movement: one tile at a time in a chosen direction after completing the current tile; no dice — with fog of war, dice make movement blind luck and can skip hard drops unfairly. Extra die → Dash (move 2), reroll → Skip (rare).
- 2026-09-26 — Exploration is "middle ground": rulebook explains every tile type/item openly; locations and chest contents hidden by fog; a few unexplained "???" secrets.
- 2026-09-26 — Tasks are drops only — clues/KC can be stacked beforehand and can't be validated.
- 2026-09-26 — Sabotage is in but light; a shield item blocks one sabotage.
- 2026-09-26 — Build in two steps: playable core first, then remaining gimmicks — all ready before the first event.
- 2026-09-26 — Stack: TS monorepo, React/Vite/PixiJS client, Fastify/WS server, Postgres/Drizzle, Keycloak OIDC + Keycloakify, Vitest/Playwright, GitHub Actions.
- 2026-09-26 — Art: CC0 tileset + OSRS wiki images + code-drawn effects (no hand-drawn art available); a pixel artist can swap the tileset later.
- 2026-09-26 — Runémon is a separate project, not part of runecrawl.
