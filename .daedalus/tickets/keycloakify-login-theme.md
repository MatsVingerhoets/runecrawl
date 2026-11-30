---
title: Create the themed Keycloak login with Keycloakify
status: doing
created: 2026-09-26
updated: 2026-11-30
---

Pixel-dungeon login theme packaged as a Keycloak theme JAR for the owner's server.

Owner 2026-11-30: pages = login, forgot password, new password; the error and logged-out pages must look right too. Only for the RuneCrawl client (per-client Login theme, not the realm). Keycloak runs as a Docker container (JAR into the mounted `providers/`, restart). He wants to SEE it before deciding the look. No Java/Maven in the workspace: the JAR is built by GitHub Actions (Keycloakify needs Maven).

Acceptance criteria:
- [ ] Login page matches the app's style
- [ ] Build produces a deployable theme JAR; install steps documented

**Progress:**
- 2026-11-30 — Look preview built for the owner: `client/src/login/LoginScreen.tsx` (pure component, Keycloak field names, same modal frame / plaque / buttons, inputs from the claim inset recipe) over a dimmed 2× crop of the board (`client/public/login/board-v1.png`, faded on every side). `/preview?scene=login&page=login|forgot|update|error|logged-out` (`&err`, `&sent`, `&user=`). `ModalButton` got `type` (submit). Captured 1280 / 1920. Waiting for his verdict; then: Keycloakify package reusing this component, CI job building the JAR, install steps.
