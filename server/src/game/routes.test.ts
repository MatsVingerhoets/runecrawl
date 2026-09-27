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
  p3: { sub: 'game-p3', username: 'p3', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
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
  let redTeamId = '';
  let greenTeamId = '';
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
    await login('p3');
    const [ev] = await db.insert(schema.events).values({ name: 'fog test', boardId: 'placeholder-v1', status: 'running' }).returning();
    eventId = ev!.id;
    const [team] = await db.insert(schema.teams).values({ eventId, name: 'Red', color: '#c33' }).returning();
    redTeamId = team!.id;
    const p1 = await db.query.users.findFirst({ where: eq(schema.users.keycloakSub, 'game-p1') });
    await db.insert(schema.teamMembers).values({ teamId: team!.id, userId: p1!.id });
    const [green] = await db.insert(schema.teams).values({ eventId, name: 'Green', color: '#3c3' }).returning();
    greenTeamId = green!.id;
    const p3 = await db.query.users.findFirst({ where: eq(schema.users.keycloakSub, 'game-p3') });
    await db.insert(schema.teamMembers).values({ teamId: green!.id, userId: p3!.id });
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
    expect(body.teams).toContainEqual(expect.objectContaining({ name: 'Red', room: 's0', roomsVisited: 1 }));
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

  /** Puts a team somewhere with a given inventory (bypassing play) so chest/door rules can be tested directly. */
  const place = async (teamId: string, currentRoom: string, extra: Partial<import('@runecrawl/shared').TeamState> = {}) => {
    const { initialState } = await import('@runecrawl/shared');
    const { placeholderBoard } = await import('./boards/placeholder.js');
    const state = { ...initialState(placeholderBoard), currentRoom, currentRoomDone: true, visited: ['s0', 's1', currentRoom], ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };

  it('opens a chest once per event: first team takes the contents, the next finds it empty', async () => {
    await place(redTeamId, 's4');
    await place(greenTeamId, 's4');
    const nothingHere = await app.inject({ method: 'POST', url: '/api/game/open-chest', cookies: cookies.p2 });
    expect(nothingHere.statusCode).toBe(409); // p2 has no team

    const red = await app.inject({ method: 'POST', url: '/api/game/open-chest', cookies: cookies.p1 });
    expect(red.statusCode).toBe(200);
    expect(red.json().items).toEqual(['key:bronze']);
    expect(red.json().view.state.inventory).toEqual({ 'key:bronze': 1 });
    expect(red.json().view.rooms.find((r: { id: string }) => r.id === 's4').chest).toEqual({ emptied: true });

    const green = await app.inject({ method: 'POST', url: '/api/game/open-chest', cookies: cookies.p3 });
    expect(green.statusCode).toBe(400);
    expect(green.json()).toEqual({ error: 'chest is empty' });
    const greenView = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p3 });
    expect(greenView.json().view.state.inventory).toEqual({});
    expect(greenView.json().view.rooms.find((r: { id: string }) => r.id === 's4').chest).toEqual({ emptied: true });

    await place(redTeamId, 's1', { inventory: { 'key:bronze': 1 } });
    expect((await app.inject({ method: 'POST', url: '/api/game/open-chest', cookies: cookies.p1 })).json()).toEqual({ error: 'no chest here' });
  });

  it('uses a key to open a locked door for this team only, then allows the move', async () => {
    await place(redTeamId, 's1', { inventory: { 'key:bronze': 1 } });
    await place(greenTeamId, 's1');
    const locked = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 });
    expect(locked.json().view.state.moves).toContainEqual({ to: 'sB', blocked: 'locked', door: 'key:bronze' });

    const noKey = await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p3, payload: { to: 'sB' } });
    expect(noKey.json()).toEqual({ error: 'needs key:bronze' });

    const used = await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p1, payload: { to: 'sB' } });
    expect(used.statusCode).toBe(200);
    expect(used.json().view.state.inventory).toEqual({ 'key:bronze': 0 });
    expect(used.json().view.edges.find((e: { to: string; door?: unknown }) => e.to === 'sB' && e.door).door).toEqual({ key: 'key:bronze', open: true });
    expect((await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p1, payload: { to: 'sB' } })).json()).toEqual({ error: 'door already open' });
    expect((await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p1, payload: { to: 's2' } })).json()).toEqual({ error: 'no door there' });

    const moved = await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.p1, payload: { to: 'sB' } });
    expect(moved.json().view.state.currentRoom).toBe('sB');
    // Green's door is still locked: doors open per team
    const greenView = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p3 });
    expect(greenView.json().view.state.moves).toContainEqual({ to: 'sB', blocked: 'locked', door: 'key:bronze' });
  });

  it('ignores any team id a client tries to smuggle in: actions always hit the caller\'s own team', async () => {
    await place(redTeamId, 's1', { inventory: { 'key:bronze': 1 } });
    await place(greenTeamId, 's1');
    const forged = await app.inject({ method: 'POST', url: '/api/game/use-key', cookies: cookies.p3, payload: { to: 'sB', teamId: redTeamId } });
    expect(forged.statusCode).toBe(400);
    const redView = await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.p1 });
    expect(redView.json().view.state.inventory).toEqual({ 'key:bronze': 1 });
  });
});
