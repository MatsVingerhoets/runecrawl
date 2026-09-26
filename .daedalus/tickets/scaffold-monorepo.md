---
title: Scaffold monorepo with client, server and shared
status: done
created: 2026-09-26
updated: 2026-09-26
---

npm workspaces: client (React+Vite), server (Fastify), shared (TS). One process on PORT serves API + client.

Acceptance criteria:
- [x] `npm run dev` serves the client and `/api/health` on 0.0.0.0:5173, prints DAEDALUS_DEV_URL
- [x] Vite allows `.matsv.me` and `workspace` hosts
- [x] `npm run lint` and `npm test` (Vitest) pass
- [x] Multi-stage Dockerfile builds; GET / returns 200 on PORT (default 3000); /data owned by app user
- [x] CI workflow runs lint, test and typecheck
