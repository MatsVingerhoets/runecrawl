import fastifyWebsocket from '@fastify/websocket';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { EventEmitter } from 'node:events';
import type { Server } from 'node:http';
import type { WebSocket } from 'ws';
import { isSameOrigin } from './auth/origin.js';
import { publicOrigin } from './auth/plugin.js';

export interface LiveMessage {
  type: 'hello' | 'update';
  eventId?: string;
  /** Teams whose state changed (every client of the event still refetches; this names who was affected). */
  teams?: string[];
  userId?: string;
  isAdmin?: boolean;
}

/** Connected clients. Only nudges go out ('update'): clients refetch /api/game so fog is always applied by the API. */
export class LiveHub {
  private readonly sockets = new Set<WebSocket>();
  add(socket: WebSocket): void {
    this.sockets.add(socket);
    socket.on('close', () => this.sockets.delete(socket));
  }
  broadcast(msg: LiveMessage): void {
    const data = JSON.stringify(msg);
    for (const s of this.sockets) if (s.readyState === s.OPEN) s.send(data);
  }
  get size(): number {
    return this.sockets.size;
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    live: LiveHub;
  }
}

/** Live-board socket. Authenticated by the session cookie on the upgrade + an Origin check (no tokens in URLs). */
export const wsPlugin = fp(async (app: FastifyInstance) => {
  // Only hand /api upgrades to @fastify/websocket. In dev, Vite's HMR socket shares this
  // http server and must keep its own 'upgrade' listener (otherwise the plugin kills it).
  const apiUpgrades = new EventEmitter();
  await app.register(fastifyWebsocket, { options: { server: apiUpgrades as unknown as Server } });
  const onUpgrade: Parameters<Server['on']>[1] = (req, socket, head) => {
    if (req.url?.startsWith('/api/')) apiUpgrades.emit('upgrade', req, socket, head);
    else if (process.env.NODE_ENV === 'production') socket.destroy();
  };
  app.server.on('upgrade', onUpgrade);
  app.addHook('onClose', async () => {
    app.server.removeListener('upgrade', onUpgrade);
  });

  const hub = new LiveHub();
  app.decorate('live', hub);

  app.get(
    '/api/ws',
    {
      websocket: true,
      onRequest: async (req, reply) => {
        if (!isSameOrigin(req.headers, publicOrigin(req))) return reply.code(403).send({ error: 'cross-site request rejected' });
        await app.requireUser(req, reply);
      },
    },
    (socket, req) => {
      hub.add(socket);
      socket.send(JSON.stringify({ type: 'hello', userId: req.auth!.userId, isAdmin: req.auth!.isAdmin } satisfies LiveMessage));
      socket.on('message', (raw: unknown) => {
        if (String(raw) === 'ping') socket.send('pong');
      });
    },
  );
}, { name: 'runecrawl-live' });
