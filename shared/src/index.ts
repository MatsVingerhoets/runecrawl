export const APP_NAME = 'RuneCrawl';

export type DbHealth = 'ok' | 'unavailable' | 'not-configured';

export interface HealthResponse {
  status: 'ok' | 'degraded';
  name: string;
  db: DbHealth;
}
