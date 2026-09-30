import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq, inArray } from 'drizzle-orm';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from '../game/boards/placeholder.js';
import { firstTaskNeighbour } from '../game/boards/probe.js';

const handle: DbHandle | null = await initDb();

const ids: Record<string, Identity> = {
  boss: { sub: 'adm-boss', username: 'boss', displayName: null, roles: ['user', 'admin'], idToken: null, keycloakSessionId: null },
  a: { sub: 'adm-a', username: 'alice', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  b: { sub: 'adm-b', username: 'bob', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  c: { sub: 'adm-c', username: 'carol', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  d: { sub: 'adm-d', username: 'dave', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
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

describe.skipIf(!handle)('admin API', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  const cookies: Record<string, Record<string, string>> = {};
  const userIds: Record<string, string> = {};
  let pausedEvents: string[] = [];
  let eventId = '';
  let teamId = '';

  const login = async (who: string) => {
    const start = await app.inject({ method: 'GET', url: '/api/auth/login' });
    const cb = await app.inject({ method: 'GET', url: `/api/auth/callback?code=${who}&state=st`, cookies: { rc_login: start.cookies.find((c) => c.name === 'rc_login')!.value } });
    cookies[who] = { [SESSION_COOKIE]: cb.cookies.find((c) => c.name === SESSION_COOKIE)!.value };
    userIds[who] = (await handle!.db.query.users.findFirst({ where: eq(schema.users.keycloakSub, ids[who]!.sub) }))!.id;
  };
  const asBoss = (method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, payload?: unknown) => app.inject({ method, url, cookies: cookies.boss, payload: payload as never });

  beforeAll(async () => {
    const db = handle!.db;
    pausedEvents = (await db.update(schema.events).set({ status: 'finished' }).where(inArray(schema.events.status, ['running', 'draft'])).returning({ id: schema.events.id })).map((r) => r.id);
    app = await buildApp({ db: handle, auth: provider });
    await app.ready();
    for (const who of Object.keys(ids)) await login(who);
  });

  afterAll(async () => {
    const db = handle!.db;
    if (eventId) await db.delete(schema.events).where(eq(schema.events.id, eventId));
    for (const id of pausedEvents) await db.update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    for (const id of Object.values(ids)) await db.delete(schema.users).where(eq(schema.users.keycloakSub, id.sub));
    await app.close();
  });

  it('is admin-only', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/admin/overview' })).statusCode).toBe(401);
    expect((await app.inject({ method: 'GET', url: '/api/admin/overview', cookies: cookies.a })).statusCode).toBe(403);
    expect((await asBoss('GET', '/api/admin/overview')).statusCode).toBe(200);
  });

  it('creates one event at a time and refuses to start it without teams', async () => {
    expect((await asBoss('POST', '/api/admin/events', { name: '  ' })).statusCode).toBe(400);
    const created = await asBoss('POST', '/api/admin/events', { name: 'Spring crawl' });
    expect(created.statusCode).toBe(200);
    eventId = created.json().id;
    expect(created.json().status).toBe('draft');
    expect((await asBoss('POST', '/api/admin/events', { name: 'Another' })).statusCode).toBe(409);
    expect((await asBoss('PATCH', `/api/admin/events/${eventId}`, { status: 'running' })).json()).toEqual({ error: 'add at least one team before starting' });
  });

  it('manages teams within the limits', async () => {
    const t = await asBoss('POST', `/api/admin/events/${eventId}/teams`, { name: 'Red', color: '#ff0000' });
    expect(t.statusCode).toBe(200);
    teamId = t.json().id;
    expect((await asBoss('POST', `/api/admin/events/${eventId}/teams`, { name: 'red' })).statusCode).toBe(409);
    for (const name of ['Green', 'Blue', 'Yellow']) expect((await asBoss('POST', `/api/admin/events/${eventId}/teams`, { name })).statusCode).toBe(200);
    expect((await asBoss('POST', `/api/admin/events/${eventId}/teams`, { name: 'Fifth' })).json()).toEqual({ error: 'at most 4 teams' });

    for (const who of ['a', 'b', 'c']) expect((await asBoss('POST', `/api/admin/teams/${teamId}/members`, { userId: userIds[who] })).statusCode).toBe(200);
    expect((await asBoss('POST', `/api/admin/teams/${teamId}/members`, { userId: userIds.d })).json()).toEqual({ error: 'a team has at most 3 players' });
    const green = (await asBoss('GET', '/api/admin/overview')).json().teams.find((x: { name: string }) => x.name === 'Green');
    expect((await asBoss('POST', `/api/admin/teams/${green.id}/members`, { userId: userIds.a })).json()).toEqual({ error: 'user is already on a team in this event' });
    expect((await asBoss('DELETE', `/api/admin/teams/${teamId}/members/${userIds.c}`)).statusCode).toBe(200);
    expect((await asBoss('DELETE', `/api/admin/teams/${green.id}`)).statusCode).toBe(200);
  });

  it('sets RSNs, locks them once the event runs, and stores daily passwords', async () => {
    expect((await asBoss('PUT', `/api/admin/users/${userIds.a}/rsn`, { rsn: 'Alice OSRS' })).statusCode).toBe(200);
    expect((await asBoss('PUT', `/api/admin/users/${userIds.a}/rsn`, { rsn: 'way too long name!' })).statusCode).toBe(400);
    expect((await asBoss('PUT', `/api/admin/events/${eventId}/passwords`, { day: '2026-10-01', password: 'moss' })).statusCode).toBe(200);
    expect((await asBoss('PUT', `/api/admin/events/${eventId}/passwords`, { day: '2026-10-01', password: 'giant' })).statusCode).toBe(200);
    expect((await asBoss('PUT', `/api/admin/events/${eventId}/passwords`, { day: 'tomorrow', password: 'x' })).statusCode).toBe(400);

    const started = await asBoss('PATCH', `/api/admin/events/${eventId}`, { status: 'running' });
    expect(started.json().status).toBe('running');
    expect(started.json().startsAt).toBeTruthy();
    expect((await asBoss('PUT', `/api/admin/users/${userIds.a}/rsn`, { rsn: 'Changed' })).statusCode).toBe(409);

    const ov = (await asBoss('GET', '/api/admin/overview')).json();
    expect(ov.passwords).toEqual([{ day: '2026-10-01', password: 'giant' }]);
    expect(ov.users.find((u: { id: string }) => u.id === userIds.a).rsn).toBe('Alice OSRS');
    expect(ov.board.rooms.length).toBeGreaterThan(20);
  });

  it('lets an admin preview the whole board without chest contents', async () => {
    // boss is on the Red team via alice's slot? no: put boss on a team of their own
    const t = await asBoss('POST', `/api/admin/events/${eventId}/teams`, { name: 'Staff', color: '#999999' });
    expect(t.statusCode).toBe(200);
    expect((await asBoss('POST', `/api/admin/teams/${t.json().id}/members`, { userId: userIds.boss })).statusCode).toBe(200);
    const res = await asBoss('GET', '/api/game?reveal=1');
    expect(res.json().revealAll).toBe(true);
    expect(res.json().view.rooms.length).toBe(148);
    expect(JSON.stringify(res.json())).not.toContain('contents');
  });

  it('undoes a counted drop and recomputes the room; fixes a team position', async () => {
    // alice plays: move to the rat tunnels, get 3 bones via the engine path (dink)
    const alice = (await handle!.db.query.users.findFirst({ where: eq(schema.users.id, userIds.a!) }))!;
    const firstCell = firstTaskNeighbour(placeholderBoard);
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.a, payload: { to: firstCell } })).statusCode).toBe(200);
    const loot = { type: 'LOOT', playerName: 'Alice OSRS', extra: { items: [{ name: 'Bones', quantity: 3 }] } };
    expect((await app.inject({ method: 'POST', url: `/api/dink/${alice.dinkToken}`, payload: loot })).json()).toMatchObject({ roomDone: true });

    const drop = (await asBoss('GET', '/api/admin/overview')).json().drops[0];
    expect(drop.itemName).toBe('Bones');
    const undone = await asBoss('POST', `/api/admin/drops/${drop.id}/undo`);
    expect(undone.json()).toEqual({ ok: true, recomputed: true });
    expect((await asBoss('POST', `/api/admin/drops/${drop.id}/undo`)).statusCode).toBe(409);
    const view = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.a })).json().view;
    expect(view.state.currentRoomDone).toBe(false);
    expect(view.state.progress).toEqual({});

    expect((await asBoss('PUT', `/api/admin/teams/${teamId}/state`, { currentRoom: 'nowhere' })).statusCode).toBe(400);
    const boss = placeholderBoard.labyrinths[0]!.boss;
    const fixed = await asBoss('PUT', `/api/admin/teams/${teamId}/state`, { currentRoom: boss, currentRoomDone: true, inventory: { 'key:bronze': 2, shield: 0 } });
    expect(fixed.statusCode).toBe(200);
    expect(fixed.json().state).toMatchObject({ currentRoom: boss, currentRoomDone: true, inventory: { 'key:bronze': 2 } });
    expect(fixed.json().state.visited).toContain(boss);
    const after = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.a })).json().view;
    expect(after.state.currentRoom).toBe(boss);

    const log = await handle!.db.select().from(schema.adminLog).where(eq(schema.adminLog.adminUserId, userIds.boss!));
    expect(log.map((l) => l.action)).toEqual(expect.arrayContaining(['event.create', 'team.create', 'user.rsn', 'event.password', 'drop.undo', 'team.state.fix']));
    await handle!.db.delete(schema.adminLog).where(eq(schema.adminLog.adminUserId, userIds.boss!));

    expect((await asBoss('PATCH', `/api/admin/events/${eventId}`, { status: 'finished' })).json().status).toBe('finished');
  });
});
