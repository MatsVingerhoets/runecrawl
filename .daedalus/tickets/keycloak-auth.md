---
title: Verify Keycloak tokens on every API and WS call
status: todo
created: 2026-09-26
updated: 2026-09-26
---

OIDC login against the owner's Keycloak; server verifies JWTs via JWKS and maps sub to our users table.

Blocked by: database-schema-migrations. Needs env vars from the user (e.g. KEYCLOAK_URL, KEYCLOAK_REALM, KEYCLOAK_CLIENT_ID).

Acceptance criteria:
- [ ] Missing/invalid token gets 401; WS rejects without token
- [ ] Requests without the `runecrawl-players` group get 403; admin endpoints require `runecrawl-admins`
- [ ] Users outside the group get a themed "not on the guest list" page
- [ ] Tests with a locally signed test JWKS
