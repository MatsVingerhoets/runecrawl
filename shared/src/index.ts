export const APP_NAME = 'RuneCrawl';

export type DbHealth = 'ok' | 'unavailable' | 'not-configured';

export interface HealthResponse {
  status: 'ok' | 'degraded';
  name: string;
  db: DbHealth;
  /** Whether Keycloak login is configured. */
  auth: boolean;
}

/** What `/api/auth/me` returns for the logged-in player. */
export interface Me {
  userId: string;
  username: string;
  displayName: string | null;
  rsn: string | null;
  roles: string[];
  isAdmin: boolean;
}
