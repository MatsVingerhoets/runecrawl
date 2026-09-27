---
title: Build the admin panel
status: done
created: 2026-09-26
updated: 2026-09-26
---

Admin-only UI + API for running the event.

Done: `/admin` page (admins only) + `/api/admin/*` (`server/src/admin/`), every mutation logged to `admin_log`.

Acceptance criteria:
- [x] Manage users (Keycloak link + RSN) and teams (max 4 teams of 3)
- [x] Create/start/end the event; set daily event passwords
- [x] Undo auto-detected drops (review uploads moves to `manual-upload-approval`, which builds uploads)
- [x] Fix team position and state (audited in `admin_log`)
