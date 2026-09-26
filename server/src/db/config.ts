import fs from 'node:fs';

export interface DbConfig {
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
}

/**
 * Managed-database wiring: DATABASE_* env vars only, password read from a file.
 * Returns null when no database is configured (e.g. CI without a DB).
 */
export function readDbConfig(env: NodeJS.ProcessEnv = process.env): DbConfig | null {
  const { DATABASE_HOST, DATABASE_PORT, DATABASE_NAME, DATABASE_USER, DATABASE_PASSWORD_FILE } = env;
  if (!DATABASE_HOST || !DATABASE_NAME || !DATABASE_USER || !DATABASE_PASSWORD_FILE) return null;
  return {
    host: DATABASE_HOST,
    port: Number(DATABASE_PORT ?? 5432),
    database: DATABASE_NAME,
    user: DATABASE_USER,
    password: fs.readFileSync(DATABASE_PASSWORD_FILE, 'utf8').trim(),
  };
}
