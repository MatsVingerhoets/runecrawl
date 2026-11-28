import { feedSeenAt, markFeedSeen } from './feed.js';
import type { FastifyInstance } from 'fastify';
import { publicRules } from '@runecrawl/shared';
import type { Db } from '../db/index.js';
import { contextForUser, expireHallTrials, moveTeam, openChestForTeam, portalTravelTeam, STALE, teamTokens, teleportTeam, viewForTeam } from './service.js';
import { acceptRewardForTeam, ANSWERED, choosePoolForTeam, rerollRewardForTeam } from './rewards.js';
import { teamRewardHistory } from './rewardHistory.js';
import { contractOffer, takeOut, useItem, useKeyForTeam } from './useItem.js';
import { roomAction } from './rooms/index.js';
import { submitClaim } from './claims.js';
import { withinEventWindow } from '../dink/service.js';

/** The team state revision the client saw (sys-16), or undefined when it sent none (then there is no stale guard). */
const revOf = (body: unknown): number | undefined => {
  const rev = (body as { rev?: unknown } | undefined)?.rev;
  return typeof rev === 'number' && Number.isInteger(rev) && rev >= 0 ? rev : undefined;
};

/** 409 for a stale click (the client refreshes and the hero says so) or an answer a teammate gave first, 400 for every other refusal. */
const refusal = (reason: string) => ({ code: reason === STALE || ANSWERED.includes(reason) ? 409 : 400, body: { error: reason } });

/** Player-facing game API. Every handler goes through the fogged view: raw state never leaves here. */
/** How often the server settles Hall trials whose time ran out (ca-06). */
const HALL_SWEEP_MS = 10_000;

export async function gameRoutes(app: FastifyInstance, opts: { db: Db }): Promise<void> {
  const { db } = opts;

  // ca-06: Hall trials whose hour ran out are settled every few seconds, so the team is put back even when nobody acts
  if (process.env.NODE_ENV !== 'test') {
    const sweep = setInterval(() => {
      expireHallTrials(db)
        .then((r) => { if (r?.teams.length) app.live.broadcast({ type: 'update', eventId: r.eventId, teams: r.teams }); })
        .catch((err: unknown) => app.log.error({ err }, 'hall sweep failed'));
    }, HALL_SWEEP_MS);
    sweep.unref();
    app.addHook('onClose', async () => clearInterval(sweep));
  }

  app.get<{ Querystring: { reveal?: string } }>('/api/game', { preHandler: app.requireUser }, async (req) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return { event: null };
    // Admins may preview the whole board (design/testing); players always get fog.
    const revealAll = req.auth!.isAdmin && req.query.reveal === '1';
    return {
      event: { id: ctx.event.id, name: ctx.event.name, startsAt: ctx.event.startsAt, endsAt: ctx.event.endsAt },
      team: { id: ctx.team.id, name: ctx.team.name, color: ctx.team.color },
      view: await viewForTeam(db, ctx, revealAll),
      teams: await teamTokens(db, ctx, revealAll),
      revealAll,
      /** feed-catch-up: up to when this member has seen the feed (null on their first look). */
      feedSeenAt: await feedSeenAt(db, ctx.team.id, req.auth!.userId),
      /** Only the rules the client renders (sys-01); the rest stays on the server. */
      rules: publicRules(ctx.rules),
    };
  });

  // feed-catch-up: the client reports what the member has now seen (a played catch-up line, a live toast)
  app.post<{ Body: { at?: unknown } }>('/api/game/feed-seen', { preHandler: app.requireUser }, async (req, reply) => {
    const at = typeof req.body?.at === 'string' ? new Date(req.body.at) : null;
    if (!at || Number.isNaN(at.getTime())) return reply.code(400).send({ error: 'bad-time' });
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(404).send({ error: 'no-game' });
    await markFeedSeen(db, ctx.team.id, req.auth!.userId, at);
    return { ok: true };
  });

  app.post<{ Body: { to?: string; rev?: number } }>('/api/game/move', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const to = typeof req.body?.to === 'string' ? req.body.to : '';
    const outcome = await moveTeam(db, ctx, to, revOf(req.body));
    if (!outcome.ok) {
      const r = refusal(outcome.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { view: outcome.view, teams: await teamTokens(db, ctx) };
  });

  /** Team actions always act on the caller's own team: there is no team parameter to forge. */
  app.post<{ Body: { rev?: number } }>('/api/game/open-chest', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const outcome = await openChestForTeam(db, ctx, revOf(req.body));
    if (!outcome.ok) {
      const r = refusal(outcome.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { view: outcome.view, items: outcome.items, mimic: outcome.mimic, teams: await teamTokens(db, ctx) };
  });

  app.post<{ Body: { to?: string; rev?: number } }>('/api/game/use-key', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const to = typeof req.body?.to === 'string' ? req.body.to : '';
    const outcome = await useKeyForTeam(db, ctx, to, req.auth!.userId, revOf(req.body));
    if (!outcome.ok) {
      const r = refusal(outcome.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id, teams: outcome.teams });
    return { view: outcome.view, teams: await teamTokens(db, ctx) };
  });

  /** Any item (sys-04): `{ item, target }`, target shape per the item registry. Always the caller's own team's item. */
  app.post<{ Body: { item?: unknown; target?: unknown; rev?: number } }>('/api/game/use-item', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const outcome = await useItem(db, ctx, { userId: req.auth!.userId, item: req.body?.item, target: req.body?.target, rev: revOf(req.body) });
    if (!outcome.ok) {
      const r = refusal(outcome.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id, teams: outcome.teams });
    return { view: outcome.view, outcome: outcome.outcome, detail: outcome.detail, teams: await teamTokens(db, ctx) };
  });

  /** A press in a special room's modal (room-types-03): `{ room, action, args }`, always the caller's own team in its own room. */
  app.post<{ Body: { room?: unknown; action?: unknown; args?: unknown; rev?: number } }>('/api/game/room-action', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const outcome = await roomAction(db, ctx, { userId: req.auth!.userId, room: req.body?.room, action: req.body?.action, args: req.body?.args, rev: revOf(req.body) });
    if (!outcome.ok) {
      const r = refusal(outcome.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { view: outcome.view, detail: outcome.detail, teams: await teamTokens(db, ctx) };
  });

  /** Blood Contract step 1 (contract-02): the team's three offered tasks, rolled once and saved (no reroll on refresh). */
  app.post('/api/game/contract-offer', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const outcome = await contractOffer(db, ctx);
    if (!outcome.ok) {
      const r = refusal(outcome.reason);
      return reply.code(r.code).send(r.body);
    }
    if (outcome.rolled) app.live.broadcast({ type: 'update', eventId: ctx.event.id, teams: [ctx.team.id] });
    return { view: outcome.view, teams: await teamTokens(db, ctx) };
  });

  /** Sealed Pouch's take-out (item-08): `{ item }` — the sealed unit is loose again, the pouch is gone. */
  app.post<{ Body: { item?: unknown; rev?: number } }>('/api/game/take-out', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const outcome = await takeOut(db, ctx, req.body?.item, req.auth!.userId, revOf(req.body));
    if (!outcome.ok) {
      const r = refusal(outcome.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id, teams: outcome.teams });
    return { view: outcome.view, outcome: outcome.outcome, detail: outcome.detail, teams: await teamTokens(db, ctx) };
  });

  /**
   * manual-upload-approval: a screenshot claim for something Dink missed — multipart `kind`, `name`, `quantity`, `day`
   * (the player's own date, for the admin's password check) and ONE image. It counts for nothing until an admin accepts it.
   */
  app.post('/api/game/claim', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    if (!withinEventWindow(ctx.event)) return reply.code(400).send({ error: 'outside-event' });
    if (!req.isMultipart()) return reply.code(400).send({ error: 'no-image' });
    const fields: Record<string, unknown> = {};
    let file: { data: Buffer; filename?: string; mimetype?: string } | null = null;
    try {
      for await (const part of req.parts()) {
        if (part.type === 'file') {
          const data = await part.toBuffer(); // throws past the 8 MB limit (app.ts)
          if (part.fieldname === 'image' && !file) file = { data, filename: part.filename, mimetype: part.mimetype };
        } else fields[part.fieldname] = part.value;
      }
    } catch {
      return reply.code(400).send({ error: 'image-too-big' });
    }
    const outcome = await submitClaim(db, ctx, req.auth!.userId, fields, file);
    if (!outcome.ok) return reply.code(400).send({ error: outcome.reason });
    app.live.broadcast({ type: 'update', eventId: ctx.event.id, teams: [ctx.team.id] });
    return { claim: outcome.claim, view: await viewForTeam(db, ctx) };
  });

  /** Boss teleport (boss-teleport-01): only from a teleport room; one-way, the team is committed to the boss. */
  // reward-02: the team's answers to a pending reward; the first member to answer wins, the next gets 409
  // reward-07: the team's own reward history; scoped by the session's team, query params only page it.
  app.get<{ Querystring: { limit?: string; before?: string } }>('/api/game/rewards/history', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(404).send({ error: 'no running event' });
    const limit = Number(req.query.limit);
    const before = req.query.before ? new Date(req.query.before) : undefined;
    return { rows: await teamRewardHistory(db, ctx.event.id, ctx.team.id, Number.isInteger(limit) && limit > 0 ? limit : 50, before && !Number.isNaN(before.getTime()) ? before : undefined) };
  });

  app.post<{ Params: { id: string }; Body: { pool?: unknown; rev?: number } }>('/api/game/rewards/:id/choose-pool', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const result = await choosePoolForTeam(db, ctx, req.params.id, req.body?.pool, revOf(req.body));
    if (!result.ok) {
      const r = refusal(result.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { ok: true, view: result.view, pending: result.pending };
  });

  app.post<{ Params: { id: string }; Body: { pick?: unknown; rev?: number } }>('/api/game/rewards/:id/accept', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const result = await acceptRewardForTeam(db, ctx, req.auth!.userId, req.params.id, req.body?.pick, revOf(req.body));
    if (!result.ok) {
      const r = refusal(result.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { ok: true, view: result.view, granted: result.granted };
  });

  app.post<{ Params: { id: string }; Body: { rev?: number } }>('/api/game/rewards/:id/reroll', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const result = await rerollRewardForTeam(db, ctx, req.auth!.userId, req.params.id, revOf(req.body));
    if (!result.ok) {
      const r = refusal(result.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { ok: true, view: result.view, pending: result.pending, replaced: result.replaced };
  });

  app.post<{ Body: { rev?: number } }>('/api/game/teleport', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const outcome = await teleportTeam(db, ctx, revOf(req.body));
    if (!outcome.ok) {
      const r = refusal(outcome.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { view: outcome.view, teams: await teamTokens(db, ctx) };
  });

  app.post<{ Body: { to?: string; rev?: number } }>('/api/game/portal-travel', { preHandler: app.requireUser }, async (req, reply) => {
    const ctx = await contextForUser(db, req.auth!.userId);
    if (!ctx) return reply.code(409).send({ error: 'no running event or not on a team' });
    const to = typeof req.body?.to === 'string' ? req.body.to : '';
    const outcome = await portalTravelTeam(db, ctx, to, revOf(req.body));
    if (!outcome.ok) {
      const r = refusal(outcome.reason);
      return reply.code(r.code).send(r.body);
    }
    app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { view: outcome.view, teams: await teamTokens(db, ctx) };
  });
}
