import type { FastifyInstance, FastifyRequest } from 'fastify';
import { eq } from 'drizzle-orm';
import { schema, type Db } from '../db/index.js';
import { recordCaCompletion } from '../game/ca/service.js';
import { contextForUser } from '../game/service.js';
import { parseDinkPayload, sameRsn } from './parse.js';
import { dinkHash, recordKill, recordLootAndKill, withinEventWindow } from './service.js';
import { logDink } from './log.js';

/** What the debug log needs from a request once its token and body are known (set by the route, written in `onSend`). */
const seen = new WeakMap<FastifyRequest, { userId: string; payload: unknown }>();

/**
 * Dink posts multipart/form-data (`payload_json` + optional `file` screenshot) or plain JSON.
 * The screenshot is drained and discarded: auto-detected drops need no proof.
 */
async function readDinkBody(req: FastifyRequest): Promise<unknown> {
  if (!req.isMultipart()) return req.body;
  let payload: unknown = null;
  const parse = (text: string) => {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  };
  for await (const part of req.parts()) {
    if (part.type === 'file') {
      // busboy reports a part with its own Content-Type as a file: payload_json may arrive this way
      if (part.fieldname === 'payload_json') parse((await part.toBuffer()).toString('utf8'));
      else {
        part.file.resume();
        await new Promise((resolve) => part.file.once('end', resolve));
      }
    } else if (part.fieldname === 'payload_json') {
      // @fastify/multipart already parses fields whose Content-Type is application/json
      if (typeof part.value === 'string') parse(part.value);
      else payload = part.value;
    }
  }
  return payload;
}

/** `POST /api/dink/:token` — the token is the player's personal secret (Dink cannot send headers). */
export async function dinkRoutes(app: FastifyInstance, opts: { db: Db }): Promise<void> {
  const { db } = opts;

  // debug log (owner 2026-11-17): every message of a known token, as received, with the answer it got — whatever
  // branch answered (ignored, refused, counted). Scoped to this plugin: only the Dink route.
  app.addHook('onSend', async (req, reply, payload) => {
    const entry = seen.get(req);
    if (!entry) return payload;
    let result: unknown = payload;
    if (typeof payload === 'string') {
      try { result = JSON.parse(payload); } catch { result = payload; }
    }
    await logDink(db, { ...entry, status: reply.statusCode, result });
    return payload;
  });

  app.post<{ Params: { token: string } }>('/api/dink/:token', async (req, reply) => {
    const user = await db.query.users.findFirst({ where: eq(schema.users.dinkToken, req.params.token) });
    if (!user) return reply.code(404).send({ error: 'unknown token' });

    const body = await readDinkBody(req);
    seen.set(req, { userId: user.id, payload: body });
    const parsed = parseDinkPayload(body);
    if (parsed.kind === 'invalid') return reply.code(400).send({ error: parsed.reason });
    if (parsed.kind === 'other') return { ignored: `notification type ${parsed.type}` };

    const playerName = parsed.kind === 'loot' ? parsed.loot.playerName : parsed.kind === 'ca' ? parsed.ca.playerName : parsed.kill.playerName;
    if (!sameRsn(playerName, user.rsn)) {
      req.log.warn({ user: user.username, playerName }, 'dink: RSN mismatch');
      return reply.code(403).send({ error: `notification is for ${playerName}, this token belongs to RSN ${user.rsn ?? '(not set)'}` });
    }

    const ctx = await contextForUser(db, user.id);
    if (!ctx) return { ignored: 'no running event or not on a team' };
    if (!withinEventWindow(ctx.event)) return { ignored: 'outside the event window' };

    // ca-03: a CA unlock or a timed kill may complete one of the event's Combat Achievements
    if (parsed.kind !== 'loot') {
      const signal = parsed.kind === 'ca' ? { kind: 'ca-unlock' as const, task: parsed.ca.task } : { kind: 'kill' as const, boss: parsed.kill.boss, seconds: parsed.kill.seconds };
      const raw = req.isMultipart() ? { ...(parsed.kind === 'ca' ? parsed.ca : parsed.kill) } : (req.body as Record<string, unknown>);
      const outcome = await recordCaCompletion(db, ctx, user.id, signal, raw, dinkHash(body));
      if (outcome.replay) return { ignored: 'duplicate webhook', ca: [] };
      if (outcome.counted.length) {
        req.log.info({ team: ctx.team.id, ca: outcome.counted }, 'dink: combat achievement completed');
        app.live.broadcast({ type: 'update', eventId: ctx.event.id });
      }
      // sys-09: the same kill is also task progress (a kill task in the room, a Blood Contract) — worth the increase of
      // this player's count, never the total. A Dink retry adds nothing: its count is no higher than the one already seen
      // (and a counted kill's drop row carries the hash, like loot).
      let kills: Awaited<ReturnType<typeof recordKill>> | null = null;
      if (parsed.kind === 'kill') {
        kills = await recordKill(db, ctx, user.id, parsed.kill, { ...raw, type: 'KILL_COUNT' }, dinkHash(body));
        if (kills.counted.length) {
          req.log.info({ team: ctx.team.id, kill: kills.counted }, 'dink: kill counted');
          app.live.broadcast({ type: 'update', eventId: ctx.event.id });
        }
      }
      return {
        ca: outcome.counted,
        duplicates: outcome.duplicates,
        ...(outcome.bonus.length ? { bonus: outcome.bonus } : {}),
        ...(outcome.hall.length ? { hall: outcome.hall } : {}),
        ...(kills?.counted.length ? { counted: kills.counted, roomDone: kills.roomDone, reward: kills.reward } : {}),
      };
    }

    const raw = { ...(req.isMultipart() ? {} : (req.body as Record<string, unknown>)), type: 'LOOT', playerName: parsed.loot.playerName, items: parsed.loot.items, source: parsed.loot.source, ...(parsed.loot.killCount != null ? { killCount: parsed.loot.killCount } : {}) };
    const outcome = await recordLootAndKill(db, ctx, user.id, parsed.loot, raw, dinkHash(body)); // the loot, and the kill its `killCount` reports
    if (outcome.replay) {
      req.log.info({ team: ctx.team.id }, 'dink: replayed webhook ignored');
      return { ignored: 'duplicate webhook', roomDone: outcome.roomDone };
    }
    if (outcome.ignored.length) req.log.info({ team: ctx.team.id, reasons: outcome.reasons }, 'dink: items counted nothing');
    if (outcome.counted.length) app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { counted: outcome.counted, ignored: outcome.ignored, roomDone: outcome.roomDone, reward: outcome.reward };
  });
}
