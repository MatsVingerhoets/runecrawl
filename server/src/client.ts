import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { FastifyInstance } from 'fastify';

const clientRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client');

/** Dev: mount Vite in middleware mode on the same port. Prod: serve the built client. */
export async function mountClient(app: FastifyInstance): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    const { default: fastifyStatic } = await import('@fastify/static');
    const dist = path.join(clientRoot, 'dist');
    await app.register(fastifyStatic, { root: dist });
    const indexHtml = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
    app.setNotFoundHandler((req, reply) => {
      if (req.method !== 'GET' || req.url.startsWith('/api')) {
        return reply.code(404).send({ error: 'Not found' });
      }
      return reply.type('text/html').send(indexHtml);
    });
    return;
  }

  const { default: middie } = await import('@fastify/middie');
  const { createServer } = await import('vite');
  await app.register(middie);
  const vite = await createServer({
    root: clientRoot,
    server: { middlewareMode: true, hmr: { server: app.server } },
    appType: 'spa',
  });
  app.use((req, res, next) => {
    if (req.url?.startsWith('/api')) return next();
    vite.middlewares(req, res, next);
  });
  app.addHook('onClose', async () => vite.close());
}
