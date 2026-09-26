import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { drizzle, type PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import { sql } from 'drizzle-orm';
import postgres from 'postgres';
import { readDbConfig, type DbConfig } from './config.js';
import * as schema from './schema.js';

export type Db = PostgresJsDatabase<typeof schema>;

export interface DbHandle {
  db: Db;
  close: () => Promise<void>;
  ping: () => Promise<boolean>;
}

/** `server/drizzle`, whether we run from src/db (tsx) or from the bundled dist/ (tsup). */
function findMigrationsFolder(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (const rel of ['../drizzle', '../../drizzle']) {
    const candidate = path.resolve(here, rel);
    if (fs.existsSync(path.join(candidate, 'meta', '_journal.json'))) return candidate;
  }
  throw new Error('drizzle migrations folder not found next to server/');
}

export function connect(config: DbConfig): DbHandle {
  const client = postgres({
    host: config.host,
    port: config.port,
    database: config.database,
    username: config.user,
    password: config.password,
    max: 10,
    onnotice: () => {},
  });
  const db = drizzle(client, { schema });
  return {
    db,
    close: () => client.end(),
    ping: async () => {
      try {
        await db.execute(sql`select 1`);
        return true;
      } catch {
        return false;
      }
    },
  };
}

/** Each tier has its own empty database: create/upgrade the schema on every boot. */
export async function runMigrations(handle: DbHandle): Promise<void> {
  await migrate(handle.db, { migrationsFolder: findMigrationsFolder() });
}

/** Connects + migrates when DATABASE_* is present; returns null otherwise. */
export async function initDb(env: NodeJS.ProcessEnv = process.env): Promise<DbHandle | null> {
  const config = readDbConfig(env);
  if (!config) return null;
  const handle = connect(config);
  await runMigrations(handle);
  return handle;
}

export { schema };
