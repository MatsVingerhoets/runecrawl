---
title: Add Postgres schema and startup migrations
status: done
created: 2026-09-26
updated: 2026-09-26
---

Drizzle schema via DATABASE_* env (password from DATABASE_PASSWORD_FILE); migrations run on server start.

Blocked by: scaffold-monorepo

Acceptance criteria:
- [x] Tables: users (keycloak_sub, rsn, is_admin), sessions, teams, team_members, events, event_passwords (per day), team_state, drops, uploads, inventory_items
- [x] Migrations run automatically on boot against an empty DB
- [x] RSN update rejected while an event is running (test)
- [x] `/api/health` reports DB connectivity
