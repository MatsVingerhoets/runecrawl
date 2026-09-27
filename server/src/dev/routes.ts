import type { FastifyInstance } from 'fastify';
import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { eq } from 'drizzle-orm';
import { SESSION_COOKIE } from '../auth/plugin.js';
import { createSession, SESSION_TTL_MS } from '../auth/sessions.js';
import { schema, type Db } from '../db/index.js';
import { ADMIN_ROLE, PLAYER_ROLE } from '../auth/roles.js';

/**
 * Dev-only: `GET /api/dev/login-as/:username?t=<token>` opens a session as an existing user so the
 * headless browser can screenshot logged-in screens. The token is random per process and only
 * printed to the server log and written to /tmp/runecrawl-dev-token inside the container (never in a
 * response) — the log buffer drops lines across tsx restarts, the file does not. Never registered
 * in production.
 */
export async function devRoutes(app: FastifyInstance, opts: { db: Db }): Promise<void> {
  const token = randomBytes(12).toString('hex');
  app.log.warn(`dev login token: ${token}`);
  console.log(`[dev] login-as token: ${token}`);
  try {
    writeFileSync('/tmp/runecrawl-dev-token', token, { mode: 0o600 });
  } catch {
    /* read-only fs: the log line is still there */
  }

  app.get<{ Params: { username: string }; Querystring: { t?: string } }>('/api/dev/login-as/:username', async (req, reply) => {
    if (req.query.t !== token) return reply.code(404).send({ error: 'not found' });
    const user = await opts.db.query.users.findFirst({ where: eq(schema.users.username, req.params.username) });
    if (!user) return reply.code(404).send({ error: 'unknown user' });
    const sid = await createSession(opts.db, {
      sub: user.keycloakSub,
      username: user.username,
      displayName: user.displayName,
      roles: user.isAdmin ? [PLAYER_ROLE, ADMIN_ROLE] : [PLAYER_ROLE],
      idToken: null,
      keycloakSessionId: null,
    });
    reply.setCookie(SESSION_COOKIE, sid, { path: '/', httpOnly: true, sameSite: 'lax', secure: 'auto', maxAge: SESSION_TTL_MS / 1000 });
    return reply.redirect('/', 302);
  });
}
