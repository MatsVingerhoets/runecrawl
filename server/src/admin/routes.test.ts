import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq, inArray } from 'drizzle-orm';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from '../game/boards/placeholder.js';
import { finishingItems, firstTaskNeighbour } from '../game/boards/probe.js';
import { killTask } from '@runecrawl/shared';

const handle: DbHandle | null = await initDb();

const ids: Record<string, Identity> = {
  boss: { sub: 'adm-boss', username: 'boss', displayName: null, roles: ['user', 'admin'], idToken: null, keycloakSessionId: null },
  a: { sub: 'adm-a', username: 'alice', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  b: { sub: 'adm-b', username: 'bob', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  c: { sub: 'adm-c', username: 'carol', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  d: { sub: 'adm-d', username: 'dave', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
  e: { sub: 'adm-e', username: 'erin', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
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

    for (const who of ['a', 'b', 'c', 'd']) expect((await asBoss('POST', `/api/admin/teams/${teamId}/members`, { userId: userIds[who] })).statusCode).toBe(200);
    expect((await asBoss('POST', `/api/admin/teams/${teamId}/members`, { userId: userIds.e })).json()).toEqual({ error: 'a team has at most 4 players' });
    const green = (await asBoss('GET', '/api/admin/overview')).json().teams.find((x: { name: string }) => x.name === 'Green');
    expect((await asBoss('POST', `/api/admin/teams/${green.id}/members`, { userId: userIds.a })).json()).toEqual({ error: 'user is already on a team in this event' });
    expect((await asBoss('DELETE', `/api/admin/teams/${teamId}/members/${userIds.c}`)).statusCode).toBe(200);
    expect((await asBoss('DELETE', `/api/admin/teams/${green.id}`)).statusCode).toBe(200);
  });

  it('lists the Combat Achievements with their enabled state for the event (ca-01)', async () => {
    const url = `/api/admin/events/${eventId}/ca`;
    expect((await app.inject({ method: 'GET', url, cookies: cookies.a })).statusCode).toBe(403);
    const all = (await asBoss('GET', url)).json().cas as { id: string; name: string; activityName: string; enabledHere: boolean }[];
    expect(all).toHaveLength(10);
    expect(all.every((c) => c.enabledHere)).toBe(true);
    expect(all.find((c) => c.id === 'corrupted-gauntlet-speed-runner')).toMatchObject({ name: 'Corrupted Gauntlet Speed-Runner', activityName: 'Corrupted Gauntlet' });
    const rules = `/api/admin/events/${eventId}/rules`;
    const before = (await asBoss('GET', rules)).json().override;
    expect((await asBoss('PUT', rules, { ...before, ca: { disabled: ['perfect-doom'] } })).statusCode).toBe(200);
    expect(((await asBoss('GET', url)).json().cas as typeof all).filter((c) => !c.enabledHere).map((c) => c.id)).toEqual(['perfect-doom']);
    const unknown = await asBoss('PUT', rules, { ca: { disabled: ['perfect-dooom'] } });
    expect(unknown.statusCode).toBe(400);
    expect((await asBoss('PUT', rules, before)).statusCode).toBe(200);
    expect((await asBoss('GET', '/api/admin/events/00000000-0000-0000-0000-000000000000/ca')).statusCode).toBe(404);
  });

  it('lists the event’s CA completions and undoes one: the row stays, marked undone, logged (ca-03)', async () => {
    const db = handle!.db;
    const [row] = await db.insert(schema.caCompletions).values({ eventId, teamId, userId: userIds.a, caId: 'doom-racer', source: 'dink-ca', tileId: 'sewers-0-0' }).returning();
    const listed = (await asBoss('GET', `/api/admin/events/${eventId}/ca`)).json().completions;
    expect(listed).toEqual([expect.objectContaining({ id: row!.id, caId: 'doom-racer', source: 'dink-ca', status: 'counted', team: 'Red' })]);
    const undo = `/api/admin/ca-completions/${row!.id}/undo`;
    expect((await app.inject({ method: 'POST', url: undo, cookies: cookies.a })).statusCode).toBe(403);
    expect((await asBoss('POST', undo)).json().completion).toMatchObject({ status: 'undone' });
    expect((await asBoss('POST', undo)).statusCode).toBe(409);
    expect((await asBoss('POST', '/api/admin/ca-completions/00000000-0000-0000-0000-000000000000/undo')).statusCode).toBe(404);
    const log = await db.select().from(schema.adminLog).where(eq(schema.adminLog.action, 'ca.undo'));
    expect(log.some((l) => (l.details as { completionId?: string }).completionId === row!.id)).toBe(true);
  });

  it('stores validated rule overrides per event and refuses to start with invalid ones (sys-01)', async () => {
    const url = `/api/admin/events/${eventId}/rules`;
    expect((await app.inject({ method: 'GET', url, cookies: cookies.a })).statusCode).toBe(403);
    expect((await app.inject({ method: 'PUT', url, cookies: cookies.a, payload: {} })).statusCode).toBe(403);

    const fresh = (await asBoss('GET', url)).json();
    expect(fresh.override).toEqual({});
    expect(fresh.effective).toEqual(fresh.defaults);
    expect(fresh.errors).toEqual([]);

    expect((await asBoss('PUT', url, { nullShard: { successChance: 0.8 } })).json().effective.nullShard.successChance).toBe(0.8);
    const bad = await asBoss('PUT', url, { nullShard: { successChance: 2 }, nope: 1 });
    expect(bad.statusCode).toBe(400);
    expect(bad.json().error).toBe('nullShard.successChance must be a number 0..1; nope is not a known rule');
    expect((await asBoss('GET', url)).json().override).toEqual({ nullShard: { successChance: 0.8 } }); // unchanged

    // stored rules that became invalid (e.g. a key renamed by a code change) block the start
    await handle!.db.update(schema.events).set({ rules: { oldKey: true } as never }).where(eq(schema.events.id, eventId));
    expect((await asBoss('GET', url)).json()).toMatchObject({ effective: null, errors: ['oldKey is not a known rule'] });
    expect((await asBoss('PATCH', `/api/admin/events/${eventId}`, { status: 'running' })).json()).toEqual({ error: 'fix the event rules before starting: oldKey is not a known rule' });
    expect((await asBoss('PUT', url, {})).statusCode).toBe(200); // reset to the defaults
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
    // room-types-02: room / crypt rules shape the board, so they stay put while teams play on it; other rules may change
    const rules = `/api/admin/events/${eventId}/rules`;
    const shaping = await asBoss('PUT', rules, { rooms: { mimicChance: 0 } });
    expect([shaping.statusCode, shaping.json().error]).toEqual([409, 'room, crypt and CA rules shape the board: they cannot change while the event is running']);
    expect((await asBoss('PUT', rules, { crypt: { relics: [] } })).statusCode).toBe(409);
    expect((await asBoss('PUT', rules, { nullShard: { successChance: 0.7 } })).statusCode).toBe(200);
    expect((await asBoss('PUT', rules, {})).statusCode).toBe(200);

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
    expect(res.json().view.rooms.length).toBe(226);
    expect(JSON.stringify(res.json())).not.toContain('contents');
    // only the public subset of the rules reaches the client (sys-01)
    expect(res.json().rules.nullShard).toEqual({ successChance: 0.5 });
    expect(JSON.stringify(res.json().rules)).not.toContain('keyDropChance');
  });

  it('undoes a counted drop and recomputes the room; fixes a team position', async () => {
    // alice plays: move to the first Monster Room and finish it via the engine path (dink)
    const alice = (await handle!.db.query.users.findFirst({ where: eq(schema.users.id, userIds.a!) }))!;
    const firstCell = firstTaskNeighbour(placeholderBoard);
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.a, payload: { to: firstCell } })).statusCode).toBe(200);
    const finish = finishingItems(placeholderBoard.rooms[firstCell]!.task!);
    expect(finish).toHaveLength(1); // one drop, so undoing it empties the progress
    const loot = { type: 'LOOT', playerName: 'Alice OSRS', extra: { items: finish } };
    expect((await app.inject({ method: 'POST', url: `/api/dink/${alice.dinkToken}`, payload: loot })).json()).toMatchObject({ roomDone: true });

    const drop = (await asBoss('GET', '/api/admin/overview')).json().drops[0];
    expect(drop.itemName).toBe(finish[0]!.name);
    const undone = await asBoss('POST', `/api/admin/drops/${drop.id}/undo`);
    expect(undone.json()).toEqual({ ok: true, recomputed: true, tracker: 'room' });
    expect((await asBoss('POST', `/api/admin/drops/${drop.id}/undo`)).statusCode).toBe(409);
    const view = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.a })).json().view;
    expect(view.state.currentRoomDone).toBe(false);
    expect(view.state.progress).toEqual({});

    // an encounter drop (sys-10): routed to the fight, undone from the fight — the room never moves
    const row = (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;
    const fight = { kind: 'mimic' as const, room: firstCell, task: { title: 'Mimic', options: [[{ items: ['Bones'], count: 5 }]] }, progress: {} };
    await handle!.db.update(schema.teamState).set({ state: { ...row.state, encounter: fight } }).where(eq(schema.teamState.teamId, teamId));
    const fightLoot = { ...loot, extra: { items: [{ name: 'Bones', quantity: 2 }], killCount: 1 } };
    expect((await app.inject({ method: 'POST', url: `/api/dink/${alice.dinkToken}`, payload: fightLoot })).json()).toMatchObject({ counted: [{ name: 'Bones', quantity: 2, tracker: 'encounter' }], roomDone: false });
    const saved = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state;
    let st = await saved();
    expect(st.encounter!.progress).toEqual({ bones: 2 });
    expect(st.progress).toEqual({});
    const fightDrop = (await asBoss('GET', '/api/admin/overview')).json().drops.find((d: { tracker: string; status: string }) => d.tracker === 'encounter' && d.status === 'counted');
    expect((await asBoss('POST', `/api/admin/drops/${fightDrop.id}/undo`)).json()).toEqual({ ok: true, recomputed: true, tracker: 'encounter' });
    st = await saved();
    expect(st.encounter!.progress).toEqual({});
    expect(st.progress).toEqual({});
    expect(st.currentRoomDone).toBe(false);
    await handle!.db.update(schema.teamState).set({ state: { ...st, encounter: null } }).where(eq(schema.teamState.teamId, teamId));

    expect((await asBoss('PUT', `/api/admin/teams/${teamId}/state`, { currentRoom: 'nowhere' })).statusCode).toBe(400);
    const boss = placeholderBoard.labyrinths[0]!.boss;
    const fixed = await asBoss('PUT', `/api/admin/teams/${teamId}/state`, { currentRoom: boss, currentRoomDone: true, inventory: { 'rune:vault': 2, shield: 0 } });
    expect(fixed.statusCode).toBe(200);
    expect(fixed.json().state).toMatchObject({ currentRoom: boss, currentRoomDone: true, inventory: { 'rune:vault': 2 } });
    expect(fixed.json().state.visited).toContain(boss);
    const after = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.a })).json().view;
    expect(after.state.currentRoom).toBe(boss);

    // crypt-02: relics are granted / taken here until crypts exist; the team panel shows them as permanent effects
    expect((await asBoss('PUT', `/api/admin/teams/${teamId}/state`, { relics: ['wishing-well'] })).statusCode).toBe(400);
    const granted = await asBoss('PUT', `/api/admin/teams/${teamId}/state`, { relics: ['tomb-seers-eye'] });
    expect(granted.json().state.relics).toEqual(['tomb-seers-eye']);
    const seer = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookies.a })).json().view;
    expect(seer.activeEffects).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'relic:tomb-seers-eye', expiresOn: 'permanent' })]));
    expect((await asBoss('PUT', `/api/admin/teams/${teamId}/state`, { relics: [] })).json().state.relics).toEqual([]);

    // contract-03 (owner 2026-11-17: "admin lift is needed"): the overview shows the contract, an admin lifts it once
    const bound = await saved();
    await handle!.db.update(schema.teamState).set({ state: { ...bound, contract: { id: 'c-lift', taskId: 'zulrah', task: killTask('Kill Zulrah 85 times', 'Zulrah', 85), progress: { 'kill:zulrah': 3 }, lockedRoom: bound.currentRoom, by: 'rival' } } }).where(eq(schema.teamState.teamId, teamId));
    const boundTeam = (await asBoss('GET', '/api/admin/overview')).json().teams.find((t: { id: string }) => t.id === teamId);
    expect(boundTeam.state.contract.task.title).toBe('Kill Zulrah 85 times');
    expect((await app.inject({ method: 'POST', url: `/api/admin/teams/${teamId}/clear-contract`, cookies: cookies.a })).statusCode).toBe(403);
    expect((await asBoss('POST', `/api/admin/teams/${teamId}/clear-contract`)).json()).toEqual({ ok: true, cleared: 'Kill Zulrah 85 times' });
    expect((await saved()).contract).toBeNull();
    expect((await asBoss('POST', `/api/admin/teams/${teamId}/clear-contract`)).statusCode).toBe(409);

    // debug log (owner 2026-11-17): everything Dink sends shows in the overview as received, with the answer it got
    const kc = { type: 'KILL_COUNT', playerName: 'Alice OSRS', accountType: 'NORMAL', extra: { boss: 'Corrupted Hunllef', count: 77, gameMessage: 'Your Corrupted Gauntlet completion count is: 77.' } };
    expect((await app.inject({ method: 'POST', url: `/api/dink/${alice.dinkToken}`, payload: kc })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: `/api/dink/${alice.dinkToken}`, payload: { type: 'LEVEL', playerName: 'Alice OSRS' } })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: `/api/dink/${alice.dinkToken}`, payload: { ...kc, playerName: 'Somebody Else' } })).statusCode).toBe(403);
    expect((await app.inject({ method: 'POST', url: '/api/dink/not-a-token', payload: kc })).statusCode).toBe(404); // unknown token: not logged
    const dink = (await asBoss('GET', '/api/admin/overview')).json().dink as { userId: string; type: string; boss: string | null; payload: unknown; status: number; result: Record<string, unknown> }[];
    expect(dink.slice(0, 3).map((d) => [d.type, d.boss, d.status])).toEqual([['KILL_COUNT', 'Corrupted Hunllef', 403], ['LEVEL', null, 200], ['KILL_COUNT', 'Corrupted Hunllef', 200]]);
    expect(dink[2]!.payload).toEqual(kc); // the whole message, untouched
    expect(dink[2]!.userId).toBe(alice.id);
    expect(dink[1]!.result).toEqual({ ignored: 'notification type LEVEL' });
    expect(String(dink[0]!.result.error)).toMatch(/Somebody Else/);
    await handle!.db.delete(schema.dinkLog).where(eq(schema.dinkLog.userId, alice.id));

    const log = await handle!.db.select().from(schema.adminLog).where(eq(schema.adminLog.adminUserId, userIds.boss!));
    expect(log.map((l) => l.action)).toEqual(expect.arrayContaining(['event.create', 'team.create', 'user.rsn', 'event.password', 'drop.undo', 'team.state.fix', 'contract.clear']));
    await handle!.db.delete(schema.adminLog).where(eq(schema.adminLog.adminUserId, userIds.boss!));

    expect((await asBoss('PATCH', `/api/admin/events/${eventId}`, { status: 'finished' })).json().status).toBe('finished');
  });
});
