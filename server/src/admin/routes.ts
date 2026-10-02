import type { FastifyInstance, FastifyReply } from 'fastify';
import type { Db } from '../db/index.js';
import * as admin from './service.js';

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

  /** Body = the full override object (replaces the stored one); `{}` resets to the dev defaults. */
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

  app.put<{ Params: { id: string }; Body: Parameters<typeof admin.fixTeamState>[2] }>('/api/admin/teams/:id/state', guard, async (req, reply) => {
    try {
      const state = await admin.fixTeamState(db, req.params.id, req.body ?? {});
      await admin.logAdmin(db, req.auth!.userId, 'team.state.fix', { teamId: req.params.id, patch: req.body, result: { currentRoom: state.currentRoom, currentRoomDone: state.currentRoomDone } });
      await nudge();
      return { ok: true, state };
    } catch (err) {
      return fail(reply, err);
    }
  });
}
