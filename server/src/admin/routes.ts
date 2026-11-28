import type { FastifyInstance, FastifyReply } from 'fastify';
import { eq } from 'drizzle-orm';
import { resolveEventRules } from '@runecrawl/shared';
import { schema, type Db } from '../db/index.js';
import * as admin from './service.js';
import { acceptClaim, claimImage, listClaims, rejectClaim } from './claims.js';
import { createReadStream } from 'node:fs';
import { eventRewards, eventRewardsAll, parseFilters, poolStats, rewardsCsv } from '../game/rewardHistory.js';

/** Admin API. Every mutation is written to admin_log with the acting admin. */
export async function adminRoutes(app: FastifyInstance, opts: { db: Db }): Promise<void> {
  const { db } = opts;
  const guard = { preHandler: app.requireAdmin };
  const fail = (reply: FastifyReply, err: unknown) => {
    if (err instanceof admin.AdminError) return reply.code(err.status).send({ error: err.message });
    throw err;
  };
  const nudge = async () => {
    const ev = await admin.currentEvent(db);
    app.live.broadcast({ type: 'update', eventId: ev?.id });
  };

  app.get('/api/admin/overview', guard, async () => admin.overview(db));

  app.put<{ Params: { id: string }; Body: { rsn?: string | null } }>('/api/admin/users/:id/rsn', guard, async (req, reply) => {
    try {
      await admin.updateUserRsn(db, req.params.id, req.body?.rsn ?? null);
      await admin.logAdmin(db, req.auth!.userId, 'user.rsn', { userId: req.params.id, rsn: req.body?.rsn ?? null });
      return { ok: true };
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.post<{ Body: { name?: string; boardId?: string } }>('/api/admin/events', guard, async (req, reply) => {
    try {
      const event = await admin.createEvent(db, req.body ?? {});
      await admin.logAdmin(db, req.auth!.userId, 'event.create', { eventId: event.id, name: event.name });
      return event;
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.patch<{ Params: { id: string }; Body: Parameters<typeof admin.updateEvent>[2] }>('/api/admin/events/:id', guard, async (req, reply) => {
    try {
      const event = await admin.updateEvent(db, req.params.id, req.body ?? {});
      await admin.logAdmin(db, req.auth!.userId, 'event.update', { eventId: event.id, patch: req.body });
      await nudge();
      return event;
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.get<{ Params: { id: string } }>('/api/admin/events/:id/rules', guard, async (req, reply) => {
    try {
      return await admin.eventRules(db, req.params.id);
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.get<{ Params: { id: string } }>('/api/admin/events/:id/ca', guard, async (req, reply) => {
    try {
      return await admin.eventCas(db, req.params.id);
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.post<{ Params: { id: string } }>('/api/admin/ca-completions/:id/undo', guard, async (req, reply) => {
    try {
      const row = await admin.undoCaCompletion(db, req.params.id);
      await admin.logAdmin(db, req.auth!.userId, 'ca.undo', { completionId: row.id, caId: row.caId, teamId: row.teamId });
      app.live.broadcast({ type: 'update', eventId: row.eventId });
      return { completion: row };
    } catch (err) {
      return fail(reply, err);
    }
  });

  /** Body = the full override object (replaces the stored one); `{}` resets to the dev defaults. */
  // reward-07: every reward of the event, filtered + paged, with per-pool rarity counts against the configured weights.
  app.get<{ Params: { id: string }; Querystring: Record<string, string | undefined> }>('/api/admin/events/:id/rewards', guard, async (req, reply) => {
    const event = await db.query.events.findFirst({ where: eq(schema.events.id, req.params.id) });
    if (!event) return reply.code(404).send({ error: 'unknown event' });
    const f = parseFilters(req.query);
    const [page, stats] = await Promise.all([eventRewards(db, event.id, f), poolStats(db, event.id, resolveEventRules(event.rules))]);
    return { ...page, page: f.page, pageSize: f.pageSize, stats };
  });
  app.get<{ Params: { id: string }; Querystring: Record<string, string | undefined> }>('/api/admin/events/:id/rewards.csv', guard, async (req, reply) => {
    const event = await db.query.events.findFirst({ where: eq(schema.events.id, req.params.id) });
    if (!event) return reply.code(404).send({ error: 'unknown event' });
    const rows = await eventRewardsAll(db, event.id, parseFilters(req.query));
    return reply.header('content-type', 'text/csv; charset=utf-8').header('content-disposition', `attachment; filename="rewards-${event.id}.csv"`).send(rewardsCsv(rows));
  });

  app.put<{ Params: { id: string }; Body: unknown }>('/api/admin/events/:id/rules', guard, async (req, reply) => {
    try {
      const effective = await admin.setEventRules(db, req.params.id, req.body ?? {});
      await admin.logAdmin(db, req.auth!.userId, 'event.rules', { eventId: req.params.id, override: req.body ?? {} });
      await nudge();
      return { ok: true, effective };
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.put<{ Params: { id: string }; Body: { day?: string; password?: string } }>('/api/admin/events/:id/passwords', guard, async (req, reply) => {
    try {
      await admin.setPassword(db, req.params.id, req.body?.day ?? '', req.body?.password ?? '');
      await admin.logAdmin(db, req.auth!.userId, 'event.password', { eventId: req.params.id, day: req.body?.day });
      return { ok: true };
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.post<{ Params: { id: string }; Body: { name?: string; color?: string } }>('/api/admin/events/:id/teams', guard, async (req, reply) => {
    try {
      const team = await admin.createTeam(db, req.params.id, req.body ?? {});
      await admin.logAdmin(db, req.auth!.userId, 'team.create', { teamId: team.id, name: team.name });
      return team;
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.delete<{ Params: { id: string } }>('/api/admin/teams/:id', guard, async (req, reply) => {
    try {
      await admin.deleteTeam(db, req.params.id);
      await admin.logAdmin(db, req.auth!.userId, 'team.delete', { teamId: req.params.id });
      return { ok: true };
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.post<{ Params: { id: string }; Body: { userId?: string } }>('/api/admin/teams/:id/members', guard, async (req, reply) => {
    try {
      await admin.addMember(db, req.params.id, req.body?.userId ?? '');
      await admin.logAdmin(db, req.auth!.userId, 'team.member.add', { teamId: req.params.id, userId: req.body?.userId });
      await nudge();
      return { ok: true };
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.delete<{ Params: { id: string; userId: string } }>('/api/admin/teams/:id/members/:userId', guard, async (req) => {
    await admin.removeMember(db, req.params.id, req.params.userId);
    await admin.logAdmin(db, req.auth!.userId, 'team.member.remove', { teamId: req.params.id, userId: req.params.userId });
    await nudge();
    return { ok: true };
  });

  // manual-upload-review: screenshot claims (the page /admin/claims, also on a phone)
  app.get('/api/admin/claims', guard, async () => {
    const ev = await admin.currentEvent(db);
    return { claims: ev ? await listClaims(db, ev.id) : [] };
  });

  app.get<{ Params: { id: string } }>('/api/admin/claims/:id/image', guard, async (req, reply) => {
    const img = /^[0-9a-f-]{36}$/i.test(req.params.id) ? await claimImage(db, req.params.id) : null;
    if (!img) return reply.code(404).send({ error: 'no image' });
    reply.header('cache-control', 'private, max-age=3600').header('x-content-type-options', 'nosniff').type(img.mime);
    return reply.send(createReadStream(img.file));
  });

  app.post<{ Params: { id: string } }>('/api/admin/claims/:id/accept', guard, async (req, reply) => {
    try {
      const r = await acceptClaim(db, req.params.id, req.auth!.userId);
      await admin.logAdmin(db, req.auth!.userId, 'claim.accept', { dropId: req.params.id, teamId: r.teamId, claim: r.claim, counted: r.counted, roomDone: r.roomDone });
      app.live.broadcast({ type: 'update', eventId: r.eventId, teams: [r.teamId] });
      return { ok: true, counted: r.counted, roomDone: r.roomDone };
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.post<{ Params: { id: string } }>('/api/admin/claims/:id/reject', guard, async (req, reply) => {
    try {
      const r = await rejectClaim(db, req.params.id);
      await admin.logAdmin(db, req.auth!.userId, 'claim.reject', { dropId: req.params.id, teamId: r.teamId, claim: r.claim });
      app.live.broadcast({ type: 'update', eventId: r.eventId, teams: [r.teamId] });
      return { ok: true };
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.post<{ Params: { id: string } }>('/api/admin/drops/:id/undo', guard, async (req, reply) => {
    try {
      const result = await admin.undoDrop(db, req.params.id);
      await admin.logAdmin(db, req.auth!.userId, 'drop.undo', { dropId: req.params.id, recomputed: result.recomputed, tracker: result.tracker });
      await nudge();
      return { ok: true, recomputed: result.recomputed, tracker: result.tracker };
    } catch (err) {
      return fail(reply, err);
    }
  });

  /** contract-03: lift a team's Blood Contract (a mis-sized task, a boss nobody can do); its tasks resume as on completion. */
  app.post<{ Params: { id: string } }>('/api/admin/teams/:id/clear-contract', guard, async (req, reply) => {
    try {
      const result = await admin.clearContract(db, req.params.id);
      await admin.logAdmin(db, req.auth!.userId, 'contract.clear', { teamId: result.teamId, task: result.taskId, title: result.title, by: result.by });
      app.live.broadcast({ type: 'update', eventId: result.eventId });
      return { ok: true, cleared: result.title };
    } catch (err) {
      return fail(reply, err);
    }
  });

  app.put<{ Params: { id: string }; Body: Parameters<typeof admin.fixTeamState>[2] }>('/api/admin/teams/:id/state', guard, async (req, reply) => {
    try {
      const state = await admin.fixTeamState(db, req.params.id, req.body ?? {});
      await admin.logAdmin(db, req.auth!.userId, 'team.state.fix', { teamId: req.params.id, patch: req.body, result: { currentRoom: state.currentRoom, currentRoomDone: state.currentRoomDone, relics: state.relics } });
      await nudge();
      return { ok: true, state };
    } catch (err) {
      return fail(reply, err);
    }
  });
}
