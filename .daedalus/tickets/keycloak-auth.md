---
title: Add Keycloak login with server-side sessions
status: todo
created: 2026-09-26
updated: 2026-09-26
---

Confidential OIDC client: server runs the code flow (`/api/auth/login`, `/api/auth/callback`, `/api/auth/logout`), stores sessions in the DB, sets an httpOnly SameSite cookie. Maps Keycloak sub to our users table.

Blocked by: database-schema-migrations. Needs env vars: KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID, KEYCLOAK_CLIENT_SECRET.

Acceptance criteria:
- [ ] Missing/invalid session gets 401; WS rejects without a session cookie; tokens never sent to the browser
- [ ] Requests without the `runecrawl-players` group get 403; admin endpoints require `runecrawl-admins`
- [ ] Users outside the group get a themed "not on the guest list" page
- [ ] Tests with a locally signed test JWKS + session cookie
