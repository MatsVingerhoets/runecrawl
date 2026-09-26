---
title: Add Keycloak login with server-side sessions
status: doing
created: 2026-09-26
updated: 2026-09-26
---

BFF (RFC 10017): confidential OIDC client with PKCE S256; server runs the code flow with `openid-client` (`/api/auth/login`, `/api/auth/callback`, `/api/auth/logout` → Keycloak end-session), stores sessions (opaque id, tokens, roles, expiry ~30 days) in a `sessions` table, sets an httpOnly Secure SameSite=Lax cookie. Maps Keycloak sub to our users table. Dedicated friends realm (name in `KEYCLOAK_REALM`); roles `admin` (owner) and `user` = player (via `runecrawl-players` group); no extra mappers. Roles read from `resource_access.<client>.roles` (`user`/`admin`); per-request game authorization (team, active) comes from our DB.

Blocked by: database-schema-migrations. Env vars KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID, KEYCLOAK_CLIENT_SECRET are present (dev).

Acceptance criteria:
- [x] Missing/invalid session gets 401; WS rejects without a session cookie; tokens never sent to the browser
- [x] Users without the `user` client role get no session (sent to `/not-invited`); admin endpoints require `admin`
- [x] WS upgrade requires the session cookie and a matching `Origin`; state-changing API calls check `Origin`/`Sec-Fetch-Site`
- [x] Session outlives Keycloak's SSO session (no daily re-login during the event); logout clears our session and hits Keycloak end-session
- [ ] Users outside the group get a themed "not on the guest list" page (page exists; screenshot check pending)
- [x] Auth flow tests against the real DB with a fake OIDC provider (openid-client owns token validation); roles/origin unit tests
- [ ] Owner completes a real login on the dev URL (needs their Keycloak credentials)
