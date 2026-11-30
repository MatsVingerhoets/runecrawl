import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import WebSocket from 'ws';
import { buildApp } from '../app.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import type { AuthProvider, Identity } from './provider.js';
import { SESSION_COOKIE } from './plugin.js';

// Integration test against the real database (self-skips in CI). Keycloak is replaced by a fake
// provider: the OIDC exchange itself is openid-client's job, everything after it is ours.
const handle: DbHandle | null = await initDb();

const identities: Record<string, Identity> = {
  player: { sub: 'sub-player', username: 'zezima', displayName: 'Zezima', roles: ['user'], idToken: 'id.player', keycloakSessionId: null },
  admin: { sub: 'sub-admin', username: 'mats', displayName: null, roles: ['user', 'admin'], idToken: null, keycloakSessionId: 'kc-1' },
  stranger: { sub: 'sub-stranger', username: 'nobody', displayName: null, roles: [], idToken: null, keycloakSessionId: null },
};

const fakeProvider: AuthProvider = {
  async startLogin(redirectUri) {
    return { url: `https://kc.example/auth?redirect_uri=${encodeURIComponent(redirectUri)}`, state: 'st', nonce: 'nc', verifier: 'vf' };
  },
  async completeLogin(callbackUrl, txn) {
    if (callbackUrl.searchParams.get('state') !== txn.state) throw new Error('state mismatch');
    const who = callbackUrl.searchParams.get('code') ?? '';
    const id = identities[who];
    if (!id) throw new Error('bad code');
    return id;
  },
  endSessionUrl(idToken, post) {
    return `https://kc.example/logout?post=${encodeURIComponent(post)}${idToken ? `&hint=${idToken}` : ''}`;
  },
};

const cookieOf = (res: { cookies: { name: string; value: string }[] }, name: string) => res.cookies.find((c) => c.name === name)?.value;

describe.skipIf(!handle)('auth flow', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp({ db: handle, auth: fakeProvider });
    app.get('/api/secret', { preHandler: app.requireUser }, async () => ({ ok: true }));
    app.post('/api/secret', { preHandler: app.requireUser }, async () => ({ ok: true }));
    app.get('/api/admin/thing', { preHandler: app.requireAdmin }, async () => ({ admin: true }));
    await app.ready();
  });

  /** Opens a real socket: resolves with the HTTP status on rejection, or the first JSON message on success. */
  const wsOrigin = () => `http://127.0.0.1:${(app.server.address() as { port: number }).port}`;
  async function wsStatus(headers: Record<string, string>): Promise<number | object> {
    if (!app.server.listening) await app.listen({ host: '127.0.0.1', port: 0 });
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(`${wsOrigin().replace('http', 'ws')}/api/ws`, { headers });
      ws.on('unexpected-response', (_req, res) => resolve(res.statusCode ?? 0));
      ws.on('message', (data) => {
        resolve(JSON.parse(String(data)) as object);
        ws.close();
      });
      ws.on('error', reject);
    });
  }

  afterAll(async () => {
    for (const id of Object.values(identities)) {
      await handle!.db.delete(schema.users).where(eq(schema.users.keycloakSub, id.sub));
    }
    await app.close(); // also closes the db handle
  });

  async function login(who: string) {
    const start = await app.inject({ method: 'GET', url: '/api/auth/login' });
    expect(start.statusCode).toBe(302);
    expect(start.headers.location).toContain('redirect_uri=http%3A%2F%2Flocalhost%3A80%2Fapi%2Fauth%2Fcallback');
    const loginCookie = cookieOf(start, 'rc_login')!;
    return app.inject({ method: 'GET', url: `/api/auth/callback?code=${who}&state=st`, cookies: { rc_login: loginCookie } });
  }

  it('rejects API and WS without a session', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/secret' })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url: '/api/auth/me' })).json()).toEqual({ me: null });
    expect((await app.inject({ method: 'GET', url: '/api/secret', cookies: { [SESSION_COOKIE]: 'forged' } })).statusCode).toBe(401);
    expect(await wsStatus({})).toBe(401);
  });

  it('redirects a logged-out page load straight to the login, once a minute (no Log in button page)', async () => {
    const html = { accept: 'text/html,application/xhtml+xml' };
    for (const url of ['/', '/?team=1', '/admin', '/admin/claims']) {
      const res = await app.inject({ method: 'GET', url, headers: html });
      expect(res.statusCode, url).toBe(302);
      expect(res.headers.location).toBe('/api/auth/login');
      expect(cookieOf(res, 'rc_login_bounce')).toBe('1');
    }
    // not a page that needs a login, not a page load, or the loop guard is set: no redirect
    for (const [url, headers, cookies] of [['/preview?scene=login', html, {}], ['/not-invited', html, {}], ['/', {}, {}], ['/', html, { rc_login_bounce: '1' }]] as const) {
      expect((await app.inject({ method: 'GET', url, headers, cookies })).statusCode, url).not.toBe(302);
    }
    // logged in: the page is served, and the login clears the loop guard
    const cb = await login('player');
    expect(cb.cookies.find((c) => c.name === 'rc_login_bounce')?.maxAge ?? 0).toBeLessThanOrEqual(0);
    const sid = cookieOf(cb, SESSION_COOKIE)!;
    expect((await app.inject({ method: 'GET', url: '/', headers: html, cookies: { [SESSION_COOKIE]: sid } })).statusCode).not.toBe(302);
  });

  it('always gives Keycloak the https callback on a public domain, even when the proxy says http (Cloudflare → proxy)', async () => {
    const host = 'runecrawl-dev.matsv.me';
    // never redirect http → https here: behind Cloudflare every https visit arrives as http (redirect loop, 2026-11-30)
    const page = await app.inject({ method: 'GET', url: '/api/auth/me', headers: { host, 'x-forwarded-proto': 'http' } });
    expect(page.statusCode).toBe(200);
    const start = await app.inject({ method: 'GET', url: '/api/auth/login', headers: { host, 'x-forwarded-proto': 'http' } });
    expect(start.headers.location).toContain(`redirect_uri=${encodeURIComponent(`https://${host}/api/auth/callback`)}`);
    for (const h of ['192.168.0.130:17004', 'localhost:5173', 'workspace:5173']) {
      const lan = await app.inject({ method: 'GET', url: '/api/auth/login', headers: { host: h, 'x-forwarded-proto': 'http' } });
      expect(lan.headers.location, h).toContain(`redirect_uri=${encodeURIComponent(`http://${h}/api/auth/callback`)}`);
    }
  });

  it('accepts the WS upgrade with a session cookie from our origin and rejects other origins', async () => {
    const sid = cookieOf(await login('player'), SESSION_COOKIE)!;
    const cookie = `${SESSION_COOKIE}=${sid}`;
    expect(await wsStatus({ cookie, origin: 'https://evil.example' })).toBe(403);
    const hello = await wsStatus({ cookie, origin: wsOrigin() });
    expect(hello).toMatchObject({ type: 'hello', isAdmin: false });
  });

  it('logs a player in, creates the user, sets only an opaque cookie', async () => {
    const cb = await login('player');
    expect(cb.statusCode).toBe(302);
    expect(cb.headers.location).toBe('/');
    const sid = cookieOf(cb, SESSION_COOKIE)!;
    expect(sid).toBeTruthy();
    expect(sid).not.toContain('.'); // not a JWT
    const raw = cb.headers['set-cookie']?.toString() ?? '';
    expect(raw).toMatch(/HttpOnly/i);
    expect(raw).toMatch(/SameSite=Lax/i);

    const me = await app.inject({ method: 'GET', url: '/api/auth/me', cookies: { [SESSION_COOKIE]: sid } });
    expect(me.statusCode).toBe(200);
    expect(me.json().me).toMatchObject({ username: 'zezima', displayName: 'Zezima', roles: ['user'], isAdmin: false, rsn: null });
    expect(JSON.stringify(me.json())).not.toContain('id.player');

    expect((await app.inject({ method: 'GET', url: '/api/secret', cookies: { [SESSION_COOKIE]: sid } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: '/api/admin/thing', cookies: { [SESSION_COOKIE]: sid } })).statusCode).toBe(403);
  });

  it('rejects cross-site mutations but accepts same-origin ones', async () => {
    const sid = cookieOf(await login('player'), SESSION_COOKIE)!;
    const evil = await app.inject({ method: 'POST', url: '/api/secret', cookies: { [SESSION_COOKIE]: sid }, headers: { origin: 'https://evil.example' } });
    expect(evil.statusCode).toBe(403);
    const ok = await app.inject({ method: 'POST', url: '/api/secret', cookies: { [SESSION_COOKIE]: sid }, headers: { origin: 'http://localhost:80' } });
    expect(ok.statusCode).toBe(200);
  });

  it('lets admins into admin routes', async () => {
    const sid = cookieOf(await login('admin'), SESSION_COOKIE)!;
    expect((await app.inject({ method: 'GET', url: '/api/admin/thing', cookies: { [SESSION_COOKIE]: sid } })).json()).toEqual({ admin: true });
    const user = await handle!.db.query.users.findFirst({ where: eq(schema.users.keycloakSub, 'sub-admin') });
    expect(user?.isAdmin).toBe(true);
  });

  it('sends users without the player role to the not-invited page without a session', async () => {
    const cb = await login('stranger');
    expect(cb.statusCode).toBe(302);
    expect(cb.headers.location).toBe('/not-invited');
    expect(cookieOf(cb, SESSION_COOKIE)).toBeUndefined();
  });

  it('refuses a callback without a matching login transaction', async () => {
    const cb = await app.inject({ method: 'GET', url: '/api/auth/callback?code=player&state=st' });
    expect(cb.statusCode).toBe(400);
    const replay = await login('player');
    const cookie = cookieOf(replay, SESSION_COOKIE);
    expect(cookie).toBeTruthy();
  });

  it('logout kills the session and redirects to Keycloak end-session with the id token hint', async () => {
    const sid = cookieOf(await login('player'), SESSION_COOKIE)!;
    const out = await app.inject({ method: 'POST', url: '/api/auth/logout', cookies: { [SESSION_COOKIE]: sid } });
    expect(out.statusCode).toBe(302);
    expect(out.headers.location).toContain('https://kc.example/logout?post=http%3A%2F%2Flocalhost%3A80%2F&hint=id.player');
    expect((await app.inject({ method: 'GET', url: '/api/auth/me', cookies: { [SESSION_COOKIE]: sid } })).json()).toEqual({ me: null });
  });

  it('logout works from the UI form (empty form-urlencoded body, same origin) instead of a 415', async () => {
    const sid = cookieOf(await login('player'), SESSION_COOKIE)!;
    const out = await app.inject({
      method: 'POST',
      url: '/api/auth/logout',
      cookies: { [SESSION_COOKIE]: sid },
      headers: { 'content-type': 'application/x-www-form-urlencoded', origin: 'http://localhost:80' },
      payload: ''
    });
    expect(out.statusCode).toBe(302);
    expect(out.headers.location).toContain('https://kc.example/logout?');
    expect((await app.inject({ method: 'GET', url: '/api/auth/me', cookies: { [SESSION_COOKIE]: sid } })).json()).toEqual({ me: null });
  });
});
