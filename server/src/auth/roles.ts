export const PLAYER_ROLE = 'user';
export const ADMIN_ROLE = 'admin';

/** Decodes a JWT payload without verifying it. Only for tokens received directly from the token endpoint over TLS. */
export function decodeJwtPayload(token: string): Record<string, unknown> {
  const part = token.split('.')[1];
  if (!part) throw new Error('not a JWT');
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8')) as Record<string, unknown>;
}

/** Keycloak puts client roles at `resource_access.<clientId>.roles` in the access token. */
export function rolesFromClaims(claims: Record<string, unknown>, clientId: string): string[] {
  const access = claims.resource_access as Record<string, { roles?: unknown }> | undefined;
  const roles = access?.[clientId]?.roles;
  return Array.isArray(roles) ? roles.filter((r): r is string => typeof r === 'string') : [];
}

export const isPlayer = (roles: readonly string[]): boolean => roles.includes(PLAYER_ROLE);
export const isAdmin = (roles: readonly string[]): boolean => roles.includes(ADMIN_ROLE);
