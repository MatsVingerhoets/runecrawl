import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { keycloakify } from 'keycloakify/vite-plugin';

// keycloakify-login-theme (owner 2026-11-30): the RuneCrawl login pages as a Keycloak login theme. `vite build` builds
// the pages; `keycloakify build` (CI: needs Java + Maven) packs them into dist_keycloak/runecrawl-login-theme.jar.
// Only a login theme: the account console stays Keycloak's own.
export default defineConfig({
  server: { allowedHosts: ['.matsv.me', 'workspace'] },
  plugins: [
    react(),
    keycloakify({
      themeName: 'runecrawl',
      accountThemeImplementation: 'none',
      keycloakVersionTargets: { '22-to-25': false, 'all-other-versions': 'runecrawl-login-theme.jar' },
    }),
  ],
});
