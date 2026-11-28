import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { initialState, taskUnits, type TeamState, type TeamView } from '@runecrawl/shared';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { firstTaskNeighbour } from './boards/probe.js';
import { sniffImage } from './claims.js';

// Integration test (self-skips without DATABASE_*): manual-upload-approval — a screenshot claim is stored as a pending
// manual drop with its image under the data dir, and counts for nothing.
const handle: DbHandle | null = await initDb();

const ids: Record<string, Identity> = {
  c1: { sub: 'claim-c1', username: 'c1', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  c2: { sub: 'claim-c2', username: 'c2', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
};
const provider: AuthProvider = {
  async startLogin() { return { url: 'https://kc.example/auth', state: 'st', nonce: 'nc', verifier: 'vf' }; },
  async completeLogin(url) { return ids[url.searchParams.get('code') ?? '']!; },
  endSessionUrl() { return null; },
};

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);
const room = firstTaskNeighbour(placeholderBoard);
const wanted = taskUnits(placeholderBoard.rooms[room]!.task!)[0]!;

/** A multipart body by hand: text fields plus one `image` file. */
function multipart(fields: Record<string, string>, image?: Buffer) {
  const boundary = '----claimtest';
  const parts: Buffer[] = [];
  for (const [k, v] of Object.entries(fields)) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`));
  if (image) parts.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="shot.png"\r\nContent-Type: image/png\r\n\r\n`), image, Buffer.from('\r\n'));
  parts.push(Buffer.from(`--${boundary}--\r\n`));
  return { payload: Buffer.concat(parts), headers: { 'content-type': `multipart/form-data; boundary=${boundary}` } };
}

describe('sniffImage', () => {
  it('knows png / jpeg / webp by their bytes, nothing else', () => {
    expect(sniffImage(PNG)).toEqual({ mime: 'image/png', ext: 'png' });
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toEqual({ mime: 'image/jpeg', ext: 'jpg' });
    expect(sniffImage(Buffer.from('RIFF0000WEBPVP8 '))).toEqual({ mime: 'image/webp', ext: 'webp' });
    expect(sniffImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull();
  });
});

describe.skipIf(!handle)('screenshot claims API', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let eventId = '', redId = '', blueId = '', paused: string[] = [];
  const cookies: Record<string, { [SESSION_COOKIE]: string }> = {};
  const dataDir = mkdtempSync(path.join(tmpdir(), 'claims-'));
  const oldDir = process.env.DAEDALUS_DATA_DIR;

  const login = async (who: string) => {
    const s = await app.inject({ method: 'GET', url: '/api/auth/login' });
    const cb = await app.inject({ method: 'GET', url: `/api/auth/callback?code=${who}&state=st`, cookies: { rc_login: s.cookies.find((c) => c.name === 'rc_login')!.value } });
    cookies[who] = { [SESSION_COOKIE]: cb.cookies.find((c) => c.name === SESSION_COOKIE)!.value };
  };
  const view = async (who: string): Promise<TeamView> => (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies[who] })).json().view;
  const claim = (who: string, fields: Record<string, string>, image?: Buffer) => app.inject({ method: 'POST', url: '/api/game/claim', cookies: cookies[who], ...multipart(fields, image) });

  beforeAll(async () => {
    process.env.DAEDALUS_DATA_DIR = dataDir;
    const db = handle!.db;
    paused = (await db.update(schema.events).set({ status: 'draft' }).where(eq(schema.events.status, 'running')).returning({ id: schema.events.id })).map((r) => r.id);
    app = await buildApp({ db: handle, auth: provider });
    await app.ready();
    for (const who of Object.keys(ids)) await login(who);
    const [ev] = await db.insert(schema.events).values({ name: 'claim test', boardId: placeholderBoard.id, status: 'running' }).returning();
    eventId = ev!.id;
    const [red] = await db.insert(schema.teams).values({ eventId, name: 'Red', color: '#c33' }).returning();
    const [blue] = await db.insert(schema.teams).values({ eventId, name: 'Blue', color: '#33c' }).returning();
    redId = red!.id; blueId = blue!.id;
    const user = async (who: string) => (await db.query.users.findFirst({ where: eq(schema.users.keycloakSub, ids[who]!.sub) }))!.id;
    await db.insert(schema.teamMembers).values({ teamId: redId, userId: await user('c1') });
    await db.insert(schema.teamMembers).values({ teamId: blueId, userId: await user('c2') });
    const state: TeamState = { ...initialState(placeholderBoard), currentRoom: room, currentRoomDone: false, visited: [placeholderBoard.labyrinths[0]!.entry, room] };
    await db.insert(schema.teamState).values({ teamId: redId, state });
    await db.insert(schema.eventPasswords).values({ eventId, day: new Date().toISOString().slice(0, 10), password: 'blue lobster' });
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

  it('the view offers what the task counts and today\'s password', async () => {
    const v = await view('c1');
    expect(v.claimChoices!.items).toContain(wanted);
    expect(v.passwords!.map((p) => p.password)).toContain('blue lobster');
    expect(v.claims).toEqual([]);
  });

  it('a claim is stored pending with its image under the data dir and counts for nothing', async () => {
    const r = await claim('c1', { kind: 'item', name: wanted, quantity: '1', day: '2026-11-28' }, PNG);
    expect(r.statusCode).toBe(200);
    const v: TeamView = r.json().view;
    expect(v.claims).toMatchObject([{ kind: 'item', name: wanted, quantity: 1, room }]);
    expect(v.state.currentRoomDone).toBe(false); // nothing counted
    const row = (await handle!.db.query.drops.findFirst({ where: eq(schema.drops.id, v.claims![0]!.id) }))!;
    expect(row).toMatchObject({ source: 'manual', status: 'pending', tileId: room, quantity: 1 });
    expect(row.raw).toMatchObject({ claim: { kind: 'item', name: wanted, day: '2026-11-28' }, file: { name: 'shot.png' } });
    const up = (await handle!.db.query.uploads.findFirst({ where: eq(schema.uploads.dropId, row.id) }))!;
    expect(up.mimeType).toBe('image/png');
    expect(existsSync(path.join(dataDir, up.path))).toBe(true);
    expect(up.path.startsWith(path.join('claims', eventId))).toBe(true);
    // the other team never sees it
    expect((await view('c2')).claims).toEqual([]);
  });

  it('refuses a claim without an image, a fake image, or something the task does not count', async () => {
    expect((await claim('c1', { kind: 'item', name: wanted })).json()).toEqual({ error: 'no-image' });
    expect((await claim('c1', { kind: 'item', name: wanted }, Buffer.from('<svg/>'))).json()).toEqual({ error: 'not-an-image' });
    expect((await claim('c1', { kind: 'item', name: 'Bronze dagger' }, PNG)).json()).toEqual({ error: 'not-claimable' });
    expect((await claim('c1', { kind: 'kill', name: 'Zulrah' }, PNG)).json()).toEqual({ error: 'not-claimable' });
    expect((await view('c1')).claims).toHaveLength(1);
  });
});
