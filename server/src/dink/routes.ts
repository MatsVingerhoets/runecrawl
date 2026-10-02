import type { FastifyInstance, FastifyRequest } from 'fastify';
import { eq } from 'drizzle-orm';
import { schema, type Db } from '../db/index.js';
import { contextForUser } from '../game/service.js';
import { parseDinkPayload, sameRsn } from './parse.js';
import { dinkHash, recordLoot, withinEventWindow } from './service.js';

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

  app.post<{ Params: { token: string } }>('/api/dink/:token', async (req, reply) => {
    const user = await db.query.users.findFirst({ where: eq(schema.users.dinkToken, req.params.token) });
    if (!user) return reply.code(404).send({ error: 'unknown token' });

    const body = await readDinkBody(req);
    const parsed = parseDinkPayload(body);
    if (parsed.kind === 'invalid') return reply.code(400).send({ error: parsed.reason });
    if (parsed.kind === 'other') return { ignored: `notification type ${parsed.type}` };

    if (!sameRsn(parsed.loot.playerName, user.rsn)) {
      req.log.warn({ user: user.username, playerName: parsed.loot.playerName }, 'dink: RSN mismatch');
      return reply.code(403).send({ error: `drop is for ${parsed.loot.playerName}, this token belongs to RSN ${user.rsn ?? '(not set)'}` });
    }

    const ctx = await contextForUser(db, user.id);
    if (!ctx) return { ignored: 'no running event or not on a team' };
    if (!withinEventWindow(ctx.event)) return { ignored: 'outside the event window' };

    const raw = { ...(req.isMultipart() ? {} : (req.body as Record<string, unknown>)), type: 'LOOT', playerName: parsed.loot.playerName, items: parsed.loot.items, source: parsed.loot.source };
    const outcome = await recordLoot(db, ctx, user.id, parsed.loot, raw, dinkHash(body));
    if (outcome.replay) {
      req.log.info({ team: ctx.team.id }, 'dink: replayed webhook ignored');
      return { ignored: 'duplicate webhook', roomDone: outcome.roomDone };
    }
    if (outcome.ignored.length) req.log.info({ team: ctx.team.id, reasons: outcome.reasons }, 'dink: items counted nothing');
    if (outcome.counted.length) app.live.broadcast({ type: 'update', eventId: ctx.event.id });
    return { counted: outcome.counted, ignored: outcome.ignored, roomDone: outcome.roomDone, reward: outcome.reward };
  });
}
