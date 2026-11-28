import Fastify, { type FastifyInstance } from 'fastify';
import { APP_NAME, CA_REGISTRY, validateCaRegistry, type HealthResponse } from '@runecrawl/shared';
import { authPlugin } from './auth/plugin.js';
import type { AuthProvider } from './auth/provider.js';
import type { DbHandle } from './db/index.js';
import fastifyMultipart from '@fastify/multipart';
import { adminRoutes } from './admin/routes.js';
import { devRoutes } from './dev/routes.js';
import { dinkRoutes } from './dink/routes.js';
import { gameRoutes } from './game/routes.js';
import { wsPlugin } from './ws.js';

export interface AppOptions {
  db?: DbHandle | null;
  auth?: AuthProvider | null;
}

export async function buildApp(opts: AppOptions = {}): Promise<FastifyInstance> {
  const caProblems = validateCaRegistry(CA_REGISTRY); // ca-01: a broken registry edit fails the start loudly, never drops CAs silently
  if (caProblems.length) throw new Error(`invalid Combat Achievement registry: ${caProblems.join('; ')}`);
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test', trustProxy: true });
  const db = opts.db ?? null;
  const auth = opts.auth ?? null;

  app.decorate('db', db);

  app.get('/api/health', async (_req, reply): Promise<HealthResponse> => {
    const dbStatus = db ? ((await db.ping()) ? 'ok' : 'unavailable') : 'not-configured';
    if (dbStatus === 'unavailable') reply.code(503);
    return { status: dbStatus === 'unavailable' ? 'degraded' : 'ok', name: APP_NAME, db: dbStatus, auth: !!auth };
  });

  if (db && auth) {
    await app.register(authPlugin, { provider: auth, db: db.db });
    await app.register(wsPlugin);
    await app.register(fastifyMultipart, { limits: { fileSize: 8 * 1024 * 1024, files: 1 } }); // before the routes that read it: Dink, screenshot claims
    await app.register(gameRoutes, { db: db.db });
    await app.register(dinkRoutes, { db: db.db });
    await app.register(adminRoutes, { db: db.db });
    if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') await app.register(devRoutes, { db: db.db });
  }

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
