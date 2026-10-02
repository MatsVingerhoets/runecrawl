import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import loot from './fixtures/loot.json' with { type: 'json' };
import { placeholderBoard } from '../game/boards/placeholder.js';
import { firstTaskNeighbour } from '../game/boards/probe.js';

const handle: DbHandle | null = await initDb();

const player: Identity = { sub: 'dink-p1', username: 'dinkp1', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null };
const provider: AuthProvider = {
  async startLogin() {
    return { url: 'https://kc.example/auth', state: 'st', nonce: 'nc', verifier: 'vf' };
  },
  async completeLogin() {
    return player;
  },
  endSessionUrl() {
    return null;
  },
};

function multipart(payload: unknown): { body: string; contentType: string } {
  const boundary = 'dinkboundary';
  const body =
    `--${boundary}\r\nContent-Disposition: form-data; name="payload_json"\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(payload)}\r\n` +
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="shot.png"\r\nContent-Type: image/png\r\n\r\nPNGBYTES\r\n--${boundary}--\r\n`;
  return { body, contentType: `multipart/form-data; boundary=${boundary}` };
}

describe.skipIf(!handle)('Dink webhook', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let eventId = '';
  let teamId = '';
  let token = '';
  let cookie: Record<string, string> = {};
  let pausedEvents: string[] = [];
  const firstCell = firstTaskNeighbour(placeholderBoard);
  const url = () => `/api/dink/${token}`;

  beforeAll(async () => {
    const db = handle!.db;
    pausedEvents = (await db.update(schema.events).set({ status: 'draft' }).where(eq(schema.events.status, 'running')).returning({ id: schema.events.id })).map((r) => r.id);
    app = await buildApp({ db: handle, auth: provider });
    await app.ready();
    const start = await app.inject({ method: 'GET', url: '/api/auth/login' });
    const cb = await app.inject({ method: 'GET', url: '/api/auth/callback?code=x&state=st', cookies: { rc_login: start.cookies.find((c) => c.name === 'rc_login')!.value } });
    cookie = { [SESSION_COOKIE]: cb.cookies.find((c) => c.name === SESSION_COOKIE)!.value };
    const user = (await db.query.users.findFirst({ where: eq(schema.users.keycloakSub, player.sub) }))!;
    token = user.dinkToken;
    await db.update(schema.users).set({ rsn: 'TheMatss' }).where(eq(schema.users.id, user.id));
    const [ev] = await db.insert(schema.events).values({ name: 'dink test', boardId: placeholderBoard.id, status: 'running', startsAt: new Date(Date.now() - 1000) }).returning();
    eventId = ev!.id;
    const [team] = await db.insert(schema.teams).values({ eventId, name: 'Blue', color: '#33c' }).returning();
    teamId = team!.id;
    await db.insert(schema.teamMembers).values({ teamId, userId: user.id });
    // step into the first task cell (Giant rats: 3 Bones)
    expect(placeholderBoard.rooms[firstCell]!.task!.title).toBe('Giant rats: 3 Bones');
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookie, payload: { to: firstCell } })).statusCode).toBe(200);
  });

  afterAll(async () => {
    const db = handle!.db;
    for (const id of pausedEvents) await db.update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    if (eventId) await db.delete(schema.events).where(eq(schema.events.id, eventId));
    await db.delete(schema.users).where(eq(schema.users.keycloakSub, player.sub));
    await app.close();
  });

  it('rejects unknown tokens and RSN mismatches', async () => {
    expect((await app.inject({ method: 'POST', url: '/api/dink/nope', payload: loot })).statusCode).toBe(404);
    const other = await app.inject({ method: 'POST', url: url(), payload: { ...loot, playerName: 'Somebody Else' } });
    expect(other.statusCode).toBe(403);
  });

  it('ignores non-LOOT notifications and rejects garbage', async () => {
    expect((await app.inject({ method: 'POST', url: url(), payload: { type: 'LEVEL', playerName: 'TheMatss' } })).json()).toEqual({ ignored: 'notification type LEVEL' });
    expect((await app.inject({ method: 'POST', url: url(), payload: 'x', headers: { 'content-type': 'text/plain' } })).statusCode).toBe(400);
  });

  it('counts needed items from a multipart Dink post, ignores the rest, and unlocks the room when done', async () => {
    const mp = multipart(loot);
    const r1 = await app.inject({ method: 'POST', url: url(), payload: mp.body, headers: { 'content-type': mp.contentType } });
    expect(r1.statusCode).toBe(200);
    expect(r1.json()).toEqual({ counted: [{ name: 'Bones', quantity: 1, tracker: 'room' }], ignored: ['Coins'], roomDone: false, reward: false });

    const game = await app.inject({ method: 'GET', url: '/api/game', cookies: cookie });
    expect(game.json().view.state.progress).toEqual({ bones: 1 });

    const two = { ...loot, extra: { ...loot.extra, items: [{ id: 526, quantity: 2, name: 'BONES' }] } };
    const r2 = await app.inject({ method: 'POST', url: url(), payload: two });
    expect(r2.json()).toMatchObject({ roomDone: true });
    const after = await app.inject({ method: 'GET', url: '/api/game', cookies: cookie });
    expect(after.json().view.state.currentRoomDone).toBe(true);
    expect(after.json().view.state.moves.some((m: { blocked?: string }) => !m.blocked)).toBe(true);

    const rows = await handle!.db.select().from(schema.drops).where(eq(schema.drops.teamId, teamId));
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.source === 'dink' && r.status === 'counted' && r.tileId === firstCell && r.tracker === 'room' && r.dinkHash?.length === 64)).toBe(true);
    expect(rows[0]!.raw).not.toHaveProperty('file');
  });

  it('counts the same webhook once: a Dink retry inside the replay window changes nothing', async () => {
    // back to an open room so there is something to count
    const second = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookie })).json().view.state.moves.find((m: { to: string; blocked?: string }) => !m.blocked && placeholderBoard.rooms[m.to]?.task)?.to as string | undefined;
    expect(second).toBeTruthy();
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookie, payload: { to: second } })).statusCode).toBe(200);
    const want = placeholderBoard.rooms[second!]!.task!.options[0]![0]!.items[0]!;
    const body = { ...loot, extra: { ...loot.extra, items: [{ id: 1, quantity: 1, name: want }], killCount: 7 } };
    const first = await app.inject({ method: 'POST', url: url(), payload: body });
    expect(first.json().counted).toEqual([{ name: want, quantity: 1, tracker: 'room' }]);
    const again = await app.inject({ method: 'POST', url: url(), payload: body });
    expect(again.json()).toEqual({ ignored: 'duplicate webhook', roomDone: first.json().roomDone });
    const mp = multipart(body); // the same body as multipart hashes the same
    expect((await app.inject({ method: 'POST', url: url(), payload: mp.body, headers: { 'content-type': mp.contentType } })).json().ignored).toBe('duplicate webhook');
    const progress = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookie })).json().view.state.progress;
    expect(progress).toEqual({ [want.toLowerCase()]: 1 });
    // the next kill is a different body (Dink counts kills) and counts again
    const next = { ...body, extra: { ...body.extra, killCount: 8 } };
    expect((await app.inject({ method: 'POST', url: url(), payload: next })).json().counted).toHaveLength(1);
    const rows = await handle!.db.select().from(schema.drops).where(eq(schema.drops.teamId, teamId));
    expect(rows.filter((r) => r.tileId === second)).toHaveLength(2);
  });

  it('ignores drops outside the event window', async () => {
    await handle!.db.update(schema.events).set({ endsAt: new Date(Date.now() - 1000) }).where(eq(schema.events.id, eventId));
    expect((await app.inject({ method: 'POST', url: url(), payload: loot })).json()).toEqual({ ignored: 'outside the event window' });
    await handle!.db.update(schema.events).set({ endsAt: null, startsAt: new Date(Date.now() + 60_000) }).where(eq(schema.events.id, eventId));
    expect((await app.inject({ method: 'POST', url: url(), payload: loot })).json()).toEqual({ ignored: 'outside the event window' });
  });
});
