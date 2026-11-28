import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { and, eq } from 'drizzle-orm';
import { CA_REGISTRY, initialState, taskUnits, type TeamState, type TeamView } from '@runecrawl/shared';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from '../game/boards/placeholder.js';
import { firstTaskNeighbour } from '../game/boards/probe.js';

// Integration test (self-skips without DATABASE_*): manual-upload-review — the admin lists, sees, accepts and rejects
// screenshot claims; accept counts like Dink, reject counts nothing, two admins at once cannot both win.
const handle: DbHandle | null = await initDb();

const ids: Record<string, Identity> = {
  boss: { sub: 'rev-boss', username: 'revboss', displayName: null, roles: ['user', 'admin'], idToken: null, keycloakSessionId: null },
  p1: { sub: 'rev-p1', username: 'revp1', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
};
const provider: AuthProvider = {
  async startLogin() { return { url: 'https://kc.example/auth', state: 'st', nonce: 'nc', verifier: 'vf' }; },
  async completeLogin(url) { return ids[url.searchParams.get('code') ?? '']!; },
  endSessionUrl() { return null; },
};

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 7)]);
const room = firstTaskNeighbour(placeholderBoard);
const wanted = taskUnits(placeholderBoard.rooms[room]!.task!)[0]!;
const today = new Date().toISOString().slice(0, 10);

function multipart(fields: Record<string, string>, image: Buffer) {
  const boundary = '----reviewtest';
  const parts: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="shot.png"\r\nContent-Type: image/png\r\n\r\n`), image, Buffer.from('\r\n'), Buffer.from(`--${boundary}--\r\n`));
  return { payload: Buffer.concat(parts), headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } };
}

describe.skipIf(!handle)('screenshot claims: admin review', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let eventId = '', teamId = '', paused: string[] = [];
  const cookies: Record<string, { [SESSION_COOKIE]: string }> = {};
  const dataDir = mkdtempSync(path.join(tmpdir(), 'review-'));
  const oldDir = process.env.DAEDALUS_DATA_DIR;

  const login = async (who: string) => {
    const s = await app.inject({ method: 'GET', url: '/api/auth/login' });
    const cb = await app.inject({ method: 'GET', url: `/api/auth/callback?code=${who}&state=st`, cookies: { rc_login: s.cookies.find((c) => c.name === 'rc_login')!.value } });
    cookies[who] = { [SESSION_COOKIE]: cb.cookies.find((c) => c.name === SESSION_COOKIE)!.value };
  };
  const send = async (name = wanted, quantity = '1'): Promise<string> => {
    const r = await app.inject({ method: 'POST', url: '/api/game/claim', cookies: cookies.p1, ...multipart({ kind: 'item', name, quantity, day: today }, PNG) });
    expect(r.statusCode).toBe(200);
    return (r.json().view as TeamView).claims!.at(-1)!.id;
  };
  const post = (id: string, what: 'accept' | 'reject', who = 'boss') => app.inject({ method: 'POST', url: `/api/admin/claims/${id}/${what}`, cookies: cookies[who] });
  const row = async (id: string) => (await handle!.db.query.drops.findFirst({ where: eq(schema.drops.id, id) }))!;
  const state = async (): Promise<TeamState> => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state;
  const resetRoom = async () => {
    const s: TeamState = { ...initialState(placeholderBoard), currentRoom: room, currentRoomDone: false, visited: [placeholderBoard.labyrinths[0]!.entry, room] };
    await handle!.db.update(schema.teamState).set({ state: s }).where(eq(schema.teamState.teamId, teamId));
  };

  beforeAll(async () => {
    process.env.DAEDALUS_DATA_DIR = dataDir;
    const db = handle!.db;
    paused = (await db.update(schema.events).set({ status: 'draft' }).where(eq(schema.events.status, 'running')).returning({ id: schema.events.id })).map((r) => r.id);
    app = await buildApp({ db: handle, auth: provider });
    await app.ready();
    for (const who of Object.keys(ids)) await login(who);
    const [ev] = await db.insert(schema.events).values({ name: 'review test', boardId: placeholderBoard.id, status: 'running' }).returning();
    eventId = ev!.id;
    const [team] = await db.insert(schema.teams).values({ eventId, name: 'Red', color: '#c33' }).returning();
    teamId = team!.id;
    const p1 = (await db.query.users.findFirst({ where: eq(schema.users.keycloakSub, ids.p1!.sub) }))!.id;
    await db.insert(schema.teamMembers).values({ teamId, userId: p1 });
    await db.insert(schema.teamState).values({ teamId, state: initialState(placeholderBoard) });
    await resetRoom();
    await db.insert(schema.eventPasswords).values({ eventId, day: today, password: 'blue lobster' });
  });

  afterAll(async () => {
    const db = handle!.db;
    for (const id of paused) await db.update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    if (eventId) await db.delete(schema.events).where(eq(schema.events.id, eventId));
    for (const id of Object.values(ids)) await db.delete(schema.users).where(eq(schema.users.keycloakSub, id.sub));
    await app.close();
    if (oldDir === undefined) delete process.env.DAEDALUS_DATA_DIR; else process.env.DAEDALUS_DATA_DIR = oldDir;
    rmSync(dataDir, { recursive: true, force: true });
  });

  it('lists the claim with its team, player, day password and an admin-only image', async () => {
    const id = await send();
    const list = (await app.inject({ method: 'GET', url: '/api/admin/claims', cookies: cookies.boss })).json().claims;
    expect(list).toMatchObject([{ id, team: { name: 'Red' }, player: 'revp1', kind: 'item', label: wanted, quantity: 1, day: today, password: 'blue lobster' }]);
    const img = await app.inject({ method: 'GET', url: list[0].image, cookies: cookies.boss });
    expect(img.statusCode).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
    expect(Buffer.compare(img.rawPayload, PNG)).toBe(0);
    expect((await app.inject({ method: 'GET', url: list[0].image, cookies: cookies.p1 })).statusCode).toBe(403);
    expect((await app.inject({ method: 'GET', url: '/api/admin/claims', cookies: cookies.p1 })).statusCode).toBe(403);
    expect((await post(id, 'accept', 'p1')).statusCode).toBe(403);
    await post(id, 'reject'); // clean up for the next case
  });

  it('accept counts it like Dink; the claim row becomes the counted drop; a second answer gets 409', async () => {
    await resetRoom();
    const id = await send();
    const r = await post(id, 'accept');
    expect(r.json()).toMatchObject({ ok: true, counted: true });
    expect(await row(id)).toMatchObject({ status: 'counted', source: 'manual', tracker: 'room' });
    expect((await state()).progress[wanted.trim().toLowerCase()]).toBe(1);
    expect((await post(id, 'accept')).statusCode).toBe(409);
    expect((await post(id, 'reject')).statusCode).toBe(409);
    const log = await handle!.db.select().from(schema.adminLog).where(eq(schema.adminLog.action, 'claim.accept'));
    expect(log.some((l) => (l.details as { dropId?: string }).dropId === id)).toBe(true);
  });

  it('reject counts nothing', async () => {
    await resetRoom();
    const id = await send();
    expect((await post(id, 'reject')).json()).toEqual({ ok: true });
    expect((await row(id)).status).toBe('rejected');
    expect((await state()).progress[wanted.trim().toLowerCase()] ?? 0).toBe(0);
  });

  it('two admins at once: exactly one wins', async () => {
    await resetRoom();
    const id = await send();
    const [a, b] = await Promise.all([post(id, 'accept'), post(id, 'reject')]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([200, 409]);
    const st = (await row(id)).status;
    expect(st === 'counted' ? a.statusCode : b.statusCode).toBe(200);
    expect((await state()).progress[wanted.trim().toLowerCase()] ?? 0).toBe(st === 'counted' ? 1 : 0);
  });

  it('an accepted CA claim is a manual ca_completions row; its drop row is not undone as a drop', async () => {
    const caId = CA_REGISTRY[0]!.id;
    const p1 = (await handle!.db.query.users.findFirst({ where: eq(schema.users.keycloakSub, ids.p1!.sub) }))!.id;
    const [d] = await handle!.db.insert(schema.drops).values({ eventId, teamId, userId: p1, tileId: room, itemName: `ca:${caId}`, quantity: 1, source: 'manual', status: 'pending', raw: { claim: { kind: 'ca', name: caId, quantity: 1, day: today } } }).returning();
    expect((await post(d!.id, 'accept')).json()).toMatchObject({ ok: true, counted: true });
    const done = await handle!.db.select().from(schema.caCompletions).where(and(eq(schema.caCompletions.teamId, teamId), eq(schema.caCompletions.caId, caId)));
    expect(done).toMatchObject([{ source: 'manual', status: 'counted', raw: { claimOf: d!.id } }]);
    expect((await row(d!.id)).status).toBe('counted');
    expect((await app.inject({ method: 'POST', url: `/api/admin/drops/${d!.id}/undo`, cookies: cookies.boss })).statusCode).toBe(409);
  });
});
