import Fastify, { type FastifyInstance } from 'fastify';
import { APP_NAME, type HealthResponse } from '@runecrawl/shared';
import type { DbHandle } from './db/index.js';

export interface AppOptions {
  db?: DbHandle | null;
}

export async function buildApp(opts: AppOptions = {}): Promise<FastifyInstance> {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });
  const db = opts.db ?? null;

  app.decorate('db', db);

  app.get('/api/health', async (_req, reply): Promise<HealthResponse> => {
    const dbStatus = db ? ((await db.ping()) ? 'ok' : 'unavailable') : 'not-configured';
    if (dbStatus === 'unavailable') reply.code(503);
    return { status: dbStatus === 'unavailable' ? 'degraded' : 'ok', name: APP_NAME, db: dbStatus };
  });

  app.addHook('onClose', async () => {
    await db?.close();
  });

  return app;
}

declare module 'fastify' {
  interface FastifyInstance {
    db: DbHandle | null;
  }
}
