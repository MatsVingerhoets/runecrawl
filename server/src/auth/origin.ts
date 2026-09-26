import type { IncomingHttpHeaders } from 'node:http';

/**
 * CSRF defence for cookie-authenticated requests (API mutations + WS upgrades):
 * the request must come from our own origin. Cookies are SameSite=Lax, which
 * already blocks cross-site POSTs; this closes the remaining gaps (WS, old browsers).
 */
export function isSameOrigin(headers: IncomingHttpHeaders, expectedOrigin: string): boolean {
  const fetchSite = headers['sec-fetch-site'];
  if (fetchSite === 'same-origin' || fetchSite === 'none') return true;
  if (fetchSite === 'cross-site') return false;
  const source = headers.origin ?? headers.referer;
  if (!source) return true; // non-browser client (curl, tests): cookie must still be present
  return safeOrigin(source) === safeOrigin(expectedOrigin); // normalised (default ports dropped)
}

function safeOrigin(url: string): string | undefined {
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
}

export const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
