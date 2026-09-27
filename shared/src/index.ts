export const APP_NAME = 'RuneCrawl';

export type DbHealth = 'ok' | 'unavailable' | 'not-configured';

export interface HealthResponse {
  status: 'ok' | 'degraded';
  name: string;
  db: DbHealth;
  /** Whether Keycloak login is configured. */
  auth: boolean;
}

/** `/api/auth/me` returns `{ me: Me | null }`. */
export interface Me {
  userId: string;
  username: string;
  displayName: string | null;
  rsn: string | null;
  roles: string[];
  isAdmin: boolean;
  /** Personal Dink webhook URL (contains the player's secret token). */
  dinkWebhookUrl: string;
}

export interface MeResponse {
  me: Me | null;
}

export * from './game/index.js';
