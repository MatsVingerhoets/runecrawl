import type { FastifyInstance } from 'fastify';
import { publicRules } from '@runecrawl/shared';
import type { Db } from '../db/index.js';
import { contextForUser, moveTeam, openChestForTeam, teamTokens, teleportTeam, useKeyForTeam, viewForTeam } from './service.js';

/** Player-facing game API. Every handler goes through the fogged view: raw state never leaves here. */
export async function gameRoutes(app: FastifyInstance, opts: { db: Db }): Promise<void> {
  const { db } = opts;

  app.get<{ Querystring: { reveal?: string } }>('/api/game', { preHandler: app.requireUser }, async (req) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return { event: null };
    // Admins may preview the whole board (design/testing); players always get fog.
    const revealAll = req.auth!.isAdmin && req.query.reveal === '1';
    return {
      event: { id: ctx.event.id, name: ctx.event.name, endsAt: ctx.event.endsAt },
      team: { id: ctx.team.id, name: ctx.team.name, color: ctx.team.color },
      view: await viewForTeam(db, ctx, revealAll),
      teams: await teamTokens(db, ctx.event.id),
      revealAll,
      /** Only the rules the client renders (sys-01); the rest stays on the server. */
      rules: publicRules(ctx.rules),
    };
  });

  app.post<{ Body: { to?: string } }>('/api/game/move', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const to = typeof req.body?.to === 'string' ? req.body.to : '';
    const outcome = await moveTeam(db, ctx, to);
    if (!outcome.ok) return reply.code(400).send({ error: outcome.reason });
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { view: outcome.view, teams: await teamTokens(db, ctx.event.id) };
  });

  /** Team actions always act on the caller's own team: there is no team parameter to forge. */
  app.post('/api/game/open-chest', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const outcome = await openChestForTeam(db, ctx);
    if (!outcome.ok) return reply.code(400).send({ error: outcome.reason });
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { view: outcome.view, items: outcome.items, teams: await teamTokens(db, ctx.event.id) };
  });

  app.post<{ Body: { to?: string } }>('/api/game/use-key', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const to = typeof req.body?.to === 'string' ? req.body.to : '';
    const outcome = await useKeyForTeam(db, ctx, to);
    if (!outcome.ok) return reply.code(400).send({ error: outcome.reason });
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { view: outcome.view, teams: await teamTokens(db, ctx.event.id) };
  });

  /** Boss teleport (boss-teleport-01): only from a teleport room; one-way, the team is committed to the boss. */
  app.post('/api/game/teleport', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const outcome = await teleportTeam(db, ctx);
    if (!outcome.ok) return reply.code(400).send({ error: outcome.reason });
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { view: outcome.view, teams: await teamTokens(db, ctx.event.id) };
  });
}
