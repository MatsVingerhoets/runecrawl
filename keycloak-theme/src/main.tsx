import { createRoot } from 'react-dom/client';
import { StrictMode } from 'react';
import { KcPage, type KcContext } from './kc.gen';

// The pages only run inside Keycloak (window.kcContext). In `vite` dev, `?page=login.ftl` (any page id) renders
// keycloakify's mock of that page, so the theme build itself can be checked without a Keycloak.
async function devMock(): Promise<KcContext | undefined> {
  if (!import.meta.env.DEV) return undefined;
  const { createGetKcContextMock } = await import('keycloakify/login/KcContext/getKcContextMock');
  const { getKcContextMock } = createGetKcContextMock({ kcContextExtension: {}, kcContextExtensionPerPage: {} });
  const page = (new URLSearchParams(window.location.search).get('page') ?? 'login.ftl') as Parameters<typeof getKcContextMock>[0]['pageId'];
  return getKcContextMock({ pageId: page });
}

const kcContext = window.kcContext ?? (await devMock());
createRoot(document.getElementById('root')!).render(
  <StrictMode>{kcContext ? <KcPage kcContext={kcContext} /> : <p style={{ color: '#e8d9b0', fontFamily: 'monospace', padding: 16 }}>No Keycloak context.</p>}</StrictMode>,
);
