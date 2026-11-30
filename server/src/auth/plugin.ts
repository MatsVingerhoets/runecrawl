import fastifyCookie from '@fastify/cookie';
import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { randomBytes } from 'node:crypto';
import type { Db } from '../db/index.js';
import { isSameOrigin, UNSAFE_METHODS } from './origin.js';
import type { AuthProvider, LoginTransaction } from './provider.js';
import { isPlayer } from './roles.js';
import { createSession, deleteSession, purgeExpiredSessions, resolveSession, SESSION_TTL_MS, type AuthContext } from './sessions.js';

export const SESSION_COOKIE = 'rc_session';
const LOGIN_COOKIE = 'rc_login';
const LOGIN_TTL_MS = 10 * 60 * 1000;
export const NOT_INVITED_PATH = '/not-invited';

export interface AuthPluginOptions {
  provider: AuthProvider;
  db: Db;
}

declare module 'fastify' {
  interface FastifyRequest {
    auth: AuthContext | null;
  }
  interface FastifyInstance {
    requireUser: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
    requireAdmin: (req: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

/** Public base URL of this deployment: APP_URL if set, else derived from the (proxied) request. */
export function publicOrigin(req: FastifyRequest): string {
  // a public domain is always https: the proxy also answers plain http, and Keycloak only accepts the https callback
  return process.env.APP_URL?.replace(/\/$/, '') ?? `${isPublicHost(req.host) ? 'https' : req.protocol}://${req.host}`;
}

/** A real domain name (runecrawl-dev.matsv.me), not localhost, the workspace alias or a bare IP (LAN / dev URL). */
export function isPublicHost(host: string): boolean {
  const name = host.replace(/:\d+$/, '').replace(/^\[|\]$/g, '');
  if (!name.includes('.') || name.endsWith('.localhost')) return false;
  return !/^[\d.]+$/.test(name) && !name.includes(':');
}

const cookieOpts = { path: '/', httpOnly: true, sameSite: 'lax' as const, secure: 'auto' as const };
const BOUNCE_COOKIE = 'rc_login_bounce';
const BOUNCE_TTL_S = 60;

/** A browser page load of the game or the admin pages (not assets, the API, previews or /not-invited). */
export function needsLoginPage(req: Pick<FastifyRequest, 'method' | 'url' | 'headers'>): boolean {
  if (req.method !== 'GET') return false;
  const path = req.url.split('?')[0]!;
  if (path !== '/' && path !== '/admin' && !path.startsWith('/admin/')) return false;
  return (req.headers.accept ?? '').includes('text/html');
}

/** Registered with fastify-plugin so the session hook and require* decorators apply app-wide. */
export const authPlugin = fp(authPluginImpl, { name: 'runecrawl-auth' });

async function authPluginImpl(app: FastifyInstance, opts: AuthPluginOptions): Promise<void> {
  const { provider, db } = opts;
  await app.register(fastifyCookie);

  // The log-out buttons are plain HTML forms (`<form method="post">`), which browsers always send as
  // application/x-www-form-urlencoded — even with no fields. Fastify has no parser for that type
  // and answered 415 before the route ran, so log out never worked from the UI. Parse it into a
  // plain object (app-wide, via fastify-plugin); nothing else here sends form bodies.
  if (!app.hasContentTypeParser('application/x-www-form-urlencoded')) {
    app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string', bodyLimit: 16 * 1024 }, (_req, body, done) => {
      done(null, Object.fromEntries(new URLSearchParams(body as string)));
    });
  }

  /** In-flight logins, keyed by a random id held in a short-lived cookie (single process is fine here). */
  const pending = new Map<string, LoginTransaction & { createdAt: number }>();
  const takeTransaction = (id: string | undefined): LoginTransaction | null => {
    if (!id) return null;
    const txn = pending.get(id);
    pending.delete(id);
    if (!txn || Date.now() - txn.createdAt > LOGIN_TTL_MS) return null;
    return txn;
  };

  app.decorateRequest('auth', null);

  // Resolve the session on every request; CSRF-check cookie-authenticated mutations.
  app.addHook('onRequest', async (req, reply) => {
    // a buddy typing the address lands on plain http: move every page/asset load to https first, so the session
    // cookie and the Keycloak callback live on the one origin Keycloak knows
    if (req.protocol === 'http' && isPublicHost(req.host) && (req.method === 'GET' || req.method === 'HEAD') && !process.env.APP_URL) {
      return reply.redirect(`https://${req.host}${req.url}`, 301);
    }
    const sid = req.cookies[SESSION_COOKIE];
    req.auth = sid ? await resolveSession(db, sid) : null;
    if (req.auth && UNSAFE_METHODS.has(req.method) && !isSameOrigin(req.headers, publicOrigin(req))) {
      return reply.code(403).send({ error: 'cross-site request rejected' });
    }
    // Owner 2026-11-30: no "Log in" button page — a logged-out browser asking for a page that needs a login gets a
    // redirect straight to Keycloak before any page is drawn (like portal.synergiejobs.be's 307). The bounce cookie
    // stops a loop (session cookie not kept, Keycloak trouble): within a minute of a bounce the page is served and
    // shows its "Log in" fallback instead.
    if (!req.auth && needsLoginPage(req) && !req.cookies[BOUNCE_COOKIE]) {
      reply.setCookie(BOUNCE_COOKIE, '1', { ...cookieOpts, maxAge: BOUNCE_TTL_S });
      return reply.redirect('/api/auth/login', 302);
    }
  });

  app.decorate('requireUser', async (req: FastifyRequest, reply: FastifyReply) => {
    if (!req.auth) return reply.code(401).send({ error: 'login required' });
    if (!isPlayer(req.auth.roles)) return reply.code(403).send({ error: 'not on the guest list' });
  });
  app.decorate('requireAdmin', async (req: FastifyRequest, reply: FastifyReply) => {
    if (!req.auth) return reply.code(401).send({ error: 'login required' });
    if (!req.auth.isAdmin) return reply.code(403).send({ error: 'admin only' });
  });

  app.get('/api/auth/login', async (req, reply) => {
    const origin = publicOrigin(req);
    const redirectUri = `${origin}/api/auth/callback`;
    const start = await provider.startLogin(redirectUri);
    const id = randomBytes(16).toString('base64url');
    pending.set(id, { state: start.state, nonce: start.nonce, verifier: start.verifier, redirectUri, createdAt: Date.now() });
    reply.setCookie(LOGIN_COOKIE, id, { ...cookieOpts, maxAge: LOGIN_TTL_MS / 1000 });
    return reply.redirect(start.url, 302);
  });

  app.get('/api/auth/callback', async (req, reply) => {
    const txn = takeTransaction(req.cookies[LOGIN_COOKIE]);
    reply.clearCookie(LOGIN_COOKIE, cookieOpts);
    if (!txn) return reply.code(400).send({ error: 'login expired, please try again' });

    const callbackUrl = new URL(req.url, txn.redirectUri);
    let identity;
    try {
      identity = await provider.completeLogin(callbackUrl, txn);
    } catch (err) {
      req.log.warn({ err }, 'login failed');
      return reply.code(400).send({ error: 'login failed' });
    }
    if (!isPlayer(identity.roles)) return reply.redirect(NOT_INVITED_PATH, 302);

    await purgeExpiredSessions(db);
    const sid = await createSession(db, identity);
    reply.setCookie(SESSION_COOKIE, sid, { ...cookieOpts, maxAge: SESSION_TTL_MS / 1000 });
    reply.clearCookie(BOUNCE_COOKIE, cookieOpts);
    return reply.redirect('/', 302);
  });

  /** 200 with `me: null` when anonymous, so a normal page load logs no console errors. */
  app.get('/api/auth/me', async (req) => {
    if (!req.auth) return { me: null };
    const { userId, username, displayName, rsn, roles, isAdmin, dinkToken } = req.auth;
    return { me: { userId, username, displayName, rsn, roles, isAdmin, dinkWebhookUrl: `${publicOrigin(req)}/api/dink/${dinkToken}` } };
  });

  app.post('/api/auth/logout', async (req, reply) => {
    const origin = publicOrigin(req);
    let idToken: string | null = null;
    if (req.auth) idToken = await deleteSession(db, req.auth.sessionId);
    reply.clearCookie(SESSION_COOKIE, cookieOpts);
    const end = provider.endSessionUrl(idToken, `${origin}/`);
    return reply.redirect(end ?? '/', 302);
  });
}
