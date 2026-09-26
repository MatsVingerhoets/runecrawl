import Fastify, { type FastifyInstance } from 'fastify';
import { APP_NAME, type HealthResponse } from '@runecrawl/shared';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: process.env.NODE_ENV !== 'test' });

  app.get('/api/health', async (): Promise<HealthResponse> => ({ status: 'ok', name: APP_NAME }));

  return app;
}
