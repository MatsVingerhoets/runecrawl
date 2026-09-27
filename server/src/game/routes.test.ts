import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';

// Integration test (self-skips without DATABASE_*): a running event on the placeholder board,
// one team with a player; a second player without a team.
const handle: DbHandle | null = await initDb();

const ids: Record<string, Identity> = {
  p1: { sub: 'game-p1', username: 'p1', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  p2: { sub: 'game-p2', username: 'p2', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
};
const provider: AuthProvider = {
  async startLogin() {
    return { url: 'https://kc.example/auth', state: 'st', nonce: 'nc', verifier: 'vf' };
  },
  async completeLogin(url) {
    return ids[url.searchParams.get('code') ?? '']!;
  },
  endSessionUrl() {
    return null;
  },
};

describe.skipIf(!handle)('game API', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let eventId = '';
  let pausedEvents: string[] = [];
  const cookies: Record<string, { [SESSION_COOKIE]: string }> = {};

  const login = async (who: string) => {
    const start = await app.inject({ method: 'GET', url: '/api/auth/login' });
    const cb = await app.inject({ method: 'GET', url: `/api/auth/callback?code=${who}&state=st`, cookies: { rc_login: start.cookies.find((c) => c.name === 'rc_login')!.value } });
    cookies[who] = { [SESSION_COOKIE]: cb.cookies.find((c) => c.name === SESSION_COOKIE)!.value };
  };

  beforeAll(async () => {
    const db = handle!.db;
    // pause any other running event (e.g. the dev seed) for the duration of this file, restored in afterAll
    pausedEvents = (await db.update(schema.events).set({ status: 'draft' }).where(eq(schema.events.status, 'running')).returning({ id: schema.events.id })).map((r) => r.id);
    app = await buildApp({ db: handle, auth: provider });
    await app.ready();
    await login('p1');
    await login('p2');
    const [ev] = await db.insert(schema.events).values({ name: 'fog test', boardId: 'placeholder-v1', status: 'running' }).returning();
    eventId = ev!.id;
    const [team] = await db.insert(schema.teams).values({ eventId, name: 'Red', color: '#c33' }).returning();
    const p1 = await db.query.users.findFirst({ where: eq(schema.users.keycloakSub, 'game-p1') });
    await db.insert(schema.teamMembers).values({ teamId: team!.id, userId: p1!.id });
  });

  afterAll(async () => {
    const db = handle!.db;
    for (const id of pausedEvents) await db.update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    if (eventId) await db.delete(schema.events).where(eq(schema.events.id, eventId));
    for (const id of Object.values(ids)) await db.delete(schema.users).where(eq(schema.users.keycloakSub, id.sub));
    await app.close();
  });

  it('requires login', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/game' })).statusCode).toBe(401);
  });

  it('tells a player without a team there is nothing to play', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p2 });
    expect(res.json()).toEqual({ event: null });
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p2, payload: { to: 's1' } })).statusCode).toBe(409);
  });

  it('returns only the fogged view: visited + adjacent rooms, no chest contents', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.team.name).toBe('Red');
    expect(body.view.rooms.map((r: { id: string }) => r.id).sort()).toEqual(['s0', 's1']);
    expect(body.view.state.currentRoom).toBe('s0');
    expect(body.teams).toEqual([expect.objectContaining({ name: 'Red', room: 's0', roomsVisited: 1 })]);
    const raw = JSON.stringify(body);
    expect(raw).not.toContain('key:bronze');
    expect(raw).not.toContain('contents');
    expect(raw).not.toContain('sB');
  });

  it('moves one room, persists it, and refuses illegal moves', async () => {
    const bad = await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: 'sB' } });
    expect(bad.statusCode).toBe(400);
    const ok = await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: 's1' } });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().view.state.currentRoom).toBe('s1');
    expect(ok.json().view.state.currentRoomDone).toBe(false);
    // rat tunnels task incomplete: cannot move on
    const stuck = await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: 's2' } });
    expect(stuck.json()).toEqual({ error: 'task-incomplete' });
    const again = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 });
    expect(again.json().view.state.currentRoom).toBe('s1');
    expect(again.json().view.rooms.map((r: { id: string }) => r.id).sort()).toEqual(['s0', 's1', 's2', 's3', 's4', 'sB']);
    // the chest room is adjacent now: visible as a chest, contents still hidden; the locked door shows its key type
    expect(again.json().view.rooms.find((r: { id: string }) => r.id === 's4').chest).toEqual({ emptied: false });
    expect(JSON.stringify(again.json())).not.toContain('contents');
    expect(again.json().view.edges.find((e: { door?: unknown }) => e.door)?.door).toEqual({ key: 'key:bronze', open: false });
  });
});
