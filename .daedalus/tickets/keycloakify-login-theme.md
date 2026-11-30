---
title: Create the themed Keycloak login with Keycloakify
status: doing
created: 2026-09-26
updated: 2026-11-30
---

Pixel-dungeon login theme packaged as a Keycloak theme JAR for the owner's server.

Owner 2026-11-30: pages = login, forgot password, new password; the error and logged-out pages must look right too. Only for the RuneCrawl client (per-client Login theme, not the realm). Keycloak runs as a Docker container (JAR into the mounted `providers/`, restart). He wants to SEE it before deciding the look. No Java/Maven in the workspace: the JAR is built by GitHub Actions (Keycloakify needs Maven).

Acceptance criteria:
- [x] Login page matches the app's style (owner 2026-11-30: "that looks really good")
- [x] Build produces a deployable theme JAR (CI job `keycloak-theme`, artifact `runecrawl-login-theme`) — CI green on 7670bbd8; JAR contents fixed 2026-11-30 (missing UI art + Tiny5 font)
- [x] Install steps documented: docs/KEYCLOAK-THEME.md (Docker `providers/`, per-client Login theme, forgot-password realm settings)
- [ ] Installed on the owner's Keycloak and checked live

**Progress:**
- 2026-11-30 — Look preview built for the owner: `client/src/login/LoginScreen.tsx` (pure component, Keycloak field names, same modal frame / plaque / buttons, inputs from the claim inset recipe) over a dimmed 2× crop of the board (`client/public/login/board-v1.png`, faded on every side). `/preview?scene=login&page=login|forgot|update|error|logged-out` (`&err`, `&sent`, `&user=`). `ModalButton` got `type` (submit). Captured 1280 / 1920. Waiting for his verdict; then: Keycloakify package reusing this component, CI job building the JAR, install steps.
- 2026-11-30 — Owner approved the look. Keycloakify package `keycloak-theme/` (workspace; Keycloakify 11.16.4, theme name `runecrawl`, login only, JAR `runecrawl-login-theme.jar` for Keycloak 26): `src/login/kcPageProps.ts` maps Keycloak pages → `LoginScreen` (login, reset password, update password, error, info incl. "You are logged out", logout confirm, page expired; everything else falls back to Keycloak's default pages). LoginScreen got hidden fields (`credentialId`, `session_code` + `confirmLogout`), `usernameHidden`, `confirm-logout` / `info` pages. Theme CSS = the app's styles.css + `theme.css` (font + background bundled by relative URL). Tests `kcPageProps.test.ts` on keycloakify's own page mocks (field names, actions, hidden inputs). `vite` dev on the theme with `?page=<id>.ftl` renders a mock — captured login + logout confirm from the theme build. CI job `keycloak-theme` (Java 21 + Maven) builds the JAR as an artifact; Dockerfile copies the new workspace's package.json. NOT verified: the Maven JAR step (only runs in CI) and a live Keycloak.
- 2026-11-30 — Owner sent the CI JAR (`runecrawl-login-theme.jar`). Unzipped: valid Keycloak 26 theme (`runecrawl`, login), our pages + Jersey font + board background, BUT the CSS links `../art/ui/*.png` (8 frame/slot/padlock images) and `../fonts/Tiny5-Regular.ttf` that were not in the JAR — `client/src/styles.css` uses absolute `/art/ui`, `/fonts` paths from `client/public/`, which the theme build never shipped. Fix: `keycloak-theme/scripts/copy-client-assets.mjs` (runs first in `npm run build`) copies every `url('/…')` file of styles.css into `keycloak-theme/public/` (gitignored copies); `vite build` now has them in `dist/art/ui` + `dist/fonts`. Next: CI rebuilds the JAR after a push → owner installs that one.
