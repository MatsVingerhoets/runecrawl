---
title: Add Postgres schema and startup migrations
status: doing
created: 2026-09-26
updated: 2026-09-26
---

Drizzle schema via DATABASE_* env (password from DATABASE_PASSWORD_FILE); migrations run on server start.

Blocked by: scaffold-monorepo

Acceptance criteria:
- [ ] Tables: users (keycloak_sub, rsn, role), teams, team_members, events, event_passwords (per day), team_state, drops, uploads, inventory_items
- [ ] Migrations run automatically on boot against an empty DB
- [ ] RSN update rejected while an event is running (test)
- [ ] `/api/health` reports DB connectivity
