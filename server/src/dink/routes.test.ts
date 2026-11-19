import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import ca from './fixtures/combat-achievement.json' with { type: 'json' };
import kill from './fixtures/kill-count.json' with { type: 'json' };
import lootFixture from './fixtures/loot.json' with { type: 'json' };
import { placeholderBoard } from '../game/boards/placeholder.js';
import { countTaskRoom, firstTaskNeighbour } from '../game/boards/probe.js';
import { caById, killTask, norm } from '@runecrawl/shared';

const handle: DbHandle | null = await initDb();

// task-pool-02: the counting tests play a Monster Room that asks 3+ of one item (the fixture's Bones become that item)
const countCell = countTaskRoom(placeholderBoard);
const need = placeholderBoard.rooms[countCell]!.task!.options[0]![0]!;
const item = need.items[0]!;
const loot = { ...lootFixture, extra: { ...lootFixture.extra, items: lootFixture.extra.items.map((i) => (i.name === 'Bones' ? { ...i, name: item } : i)) } };
// the CA bonus tests use a bonus room whose CA a CA unlock reports (the drawn tasks decide which CAs the board has)
const bonusRoom = Object.values(placeholderBoard.rooms).find((r) => r.caBonus && caById(r.caBonus.caId)?.detection.mode === 'ca-unlock')!;
const bonusCa = caById(bonusRoom.caBonus!.caId)!;
const finishItem = (r: typeof bonusRoom) => r.task!.options[0]![0]!.items[0]!;
const bonusPayload = (content: string) => ({ ...ca, content, extra: { ...ca.extra, task: (bonusCa.detection as { taskName: string }).taskName } });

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
    // step into the first task cell, then stand the team in the counting room
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookie, payload: { to: firstCell } })).statusCode).toBe(200);
    const row = (await db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;
    await db.update(schema.teamState).set({ state: { ...row.state, currentRoom: countCell, currentRoomDone: false, progress: {}, visited: [...row.state.visited, countCell] } }).where(eq(schema.teamState.teamId, teamId));
  });

  afterAll(async () => {
    const db = handle!.db;
    for (const id of pausedEvents) await db.update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    if (eventId) await db.delete(schema.events).where(eq(schema.events.id, eventId));
    await db.delete(schema.users).where(eq(schema.users.keycloakSub, player.sub));
    await db.delete(schema.users).where(eq(schema.users.keycloakSub, 'dink-p2'));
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

  it('a PET notification goes the way of a drop: off its boss it counts nothing (owner 2026-10-22: a pet clears its boss)', async () => {
    const r = await app.inject({ method: 'POST', url: url(), payload: { type: 'PET', playerName: 'TheMatss', extra: { petName: 'Vorki', milestone: '50 killcount' } } });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ counted: [], ignored: ['Vorki'], roomDone: false });
    expect((await app.inject({ method: 'POST', url: url(), payload: { type: 'PET', playerName: 'TheMatss', extra: {} } })).json()).toEqual({ ignored: 'notification type PET without petName' });
  });

  it('counts needed items from a multipart Dink post, ignores the rest, and unlocks the room when done', async () => {
    const mp = multipart(loot);
    const r1 = await app.inject({ method: 'POST', url: url(), payload: mp.body, headers: { 'content-type': mp.contentType } });
    expect(r1.statusCode).toBe(200);
    expect(r1.json()).toEqual({ counted: [{ name: item, quantity: 1, tracker: 'room' }], ignored: ['Coins'], roomDone: false, reward: false });

    const game = await app.inject({ method: 'GET', url: '/api/game', cookies: cookie });
    expect(game.json().view.state.progress).toEqual({ [norm(item)]: 1 });

    const two = { ...loot, extra: { ...loot.extra, items: [{ id: 526, quantity: need.count - 1, name: item.toUpperCase() }] } };
    const r2 = await app.inject({ method: 'POST', url: url(), payload: two });
    expect(r2.json()).toMatchObject({ roomDone: true });
    const after = await app.inject({ method: 'GET', url: '/api/game', cookies: cookie });
    expect(after.json().view.state.currentRoomDone).toBe(true);
    expect(after.json().view.state.moves.some((m: { blocked?: string }) => !m.blocked)).toBe(true);

    const rows = await handle!.db.select().from(schema.drops).where(eq(schema.drops.teamId, teamId));
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.source === 'dink' && r.status === 'counted' && r.tileId === countCell && r.tracker === 'room' && r.dinkHash?.length === 64)).toBe(true);
    expect(rows[0]!.raw).not.toHaveProperty('file');
  });

  it('counts clue casket loot from the loot notifier and ignores the CLUE notification of the same casket (task-pool-03: never twice)', async () => {
    const third = countTaskRoom(placeholderBoard, 3, [countCell, countTaskRoom(placeholderBoard, 3, [countCell])]); // not the replay test's room
    const want = placeholderBoard.rooms[third]!.task!.options[0]![0]!.items[0]!;
    const row = (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;
    await handle!.db.update(schema.teamState).set({ state: { ...row.state, currentRoom: third, currentRoomDone: false, progress: {}, visited: [...row.state.visited, third] } }).where(eq(schema.teamState.teamId, teamId));
    const items = [{ id: 1, quantity: 1, priceEach: 10, name: want }];
    const casket = { ...loot, extra: { ...loot.extra, items, source: 'Reward casket (easy)', category: 'EVENT', killCount: 41 } };
    expect((await app.inject({ method: 'POST', url: url(), payload: casket })).json()).toMatchObject({ counted: [{ name: want, quantity: 1, tracker: 'room' }] });
    const clue = { type: 'CLUE', playerName: 'TheMatss', extra: { clueType: 'Easy', numberCompleted: 41, items } };
    expect((await app.inject({ method: 'POST', url: url(), payload: clue })).json()).toEqual({ ignored: 'notification type CLUE' });
    expect((await handle!.db.select().from(schema.drops).where(eq(schema.drops.teamId, teamId))).filter((d) => d.tileId === third)).toHaveLength(1);
  });

  it('counts the same webhook once: a Dink retry inside the replay window changes nothing', async () => {
    // back to an open room so there is something to count
    const second = countTaskRoom(placeholderBoard, 3, [countCell]); // two kills in, still open
    const row = (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;
    await handle!.db.update(schema.teamState).set({ state: { ...row.state, currentRoom: second, currentRoomDone: false, progress: {}, visited: [...row.state.visited, second] } }).where(eq(schema.teamState.teamId, teamId));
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

  it('records a Combat Achievement from a CA unlock once per team: a second member’s Dink of the same kill and a retry are not counted again (ca-03)', async () => {
    const db = handle!.db;
    const r = await app.inject({ method: 'POST', url: url(), payload: ca });
    expect(r.json()).toEqual({ ca: ['doom-racer'], duplicates: [] });
    const room = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookie })).json().view.state.currentRoom;
    const rows = await db.select().from(schema.caCompletions).where(eq(schema.caCompletions.teamId, teamId));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ caId: 'doom-racer', source: 'dink-ca', status: 'counted', tileId: room, eventId });
    expect((await app.inject({ method: 'POST', url: url(), payload: ca })).json()).toEqual({ ignored: 'duplicate webhook', ca: [] });
    // a teammate in the same group kill: their own Dink, the same CA → one completion
    const [mate] = await db.insert(schema.users).values({ keycloakSub: 'dink-p2', username: 'dinkp2', rsn: 'Mate Two' }).returning();
    await db.insert(schema.teamMembers).values({ teamId, userId: mate!.id });
    expect((await app.inject({ method: 'POST', url: `/api/dink/${mate!.dinkToken}`, payload: { ...ca, playerName: 'Mate Two' } })).json()).toEqual({ ca: [], duplicates: ['doom-racer'] });
    expect(await db.select().from(schema.caCompletions).where(eq(schema.caCompletions.teamId, teamId))).toHaveLength(1);
    // CAs repeat (owner Q7): outside the team window the same CA counts again
    await db.update(schema.events).set({ rules: { ca: { teamWindowSeconds: 0 } } }).where(eq(schema.events.id, eventId));
    expect((await app.inject({ method: 'POST', url: url(), payload: { ...ca, extra: { ...ca.extra, totalPoints: 1337 }, content: 'again' } })).json()).toEqual({ ca: ['doom-racer'], duplicates: [] });
    expect(await db.select().from(schema.caCompletions).where(eq(schema.caCompletions.teamId, teamId))).toHaveLength(2);
    await db.update(schema.events).set({ rules: {} }).where(eq(schema.events.id, eventId));
  });

  it('a timed kill completes a kill-time CA only under its limit; other CA tasks, RSN mismatches and disabled CAs count nothing', async () => {
    const db = handle!.db;
    const mp = multipart(kill); // PT6M2.4S < 365 s
    expect((await app.inject({ method: 'POST', url: url(), payload: mp.body, headers: { 'content-type': mp.contentType } })).json()).toEqual({ ca: ['corrupted-gauntlet-speed-runner'], duplicates: [] });
    const slow = { ...kill, extra: { ...kill.extra, count: 70, time: 'PT6M5S' } };
    expect((await app.inject({ method: 'POST', url: url(), payload: slow })).json()).toEqual({ ca: [], duplicates: [] });
    const untimed = { ...kill, extra: { boss: 'Corrupted Hunllef', count: 71 } };
    expect((await app.inject({ method: 'POST', url: url(), payload: untimed })).json()).toEqual({ ca: [], duplicates: [] });
    expect((await app.inject({ method: 'POST', url: url(), payload: { ...ca, extra: { ...ca.extra, task: 'Peach Conjurer' } } })).json()).toEqual({ ca: [], duplicates: [] });
    expect((await app.inject({ method: 'POST', url: url(), payload: { ...ca, playerName: 'Somebody Else' } })).statusCode).toBe(403);
    await db.update(schema.events).set({ rules: { ca: { disabled: ['perfect-doom'] } } }).where(eq(schema.events.id, eventId));
    expect((await app.inject({ method: 'POST', url: url(), payload: { ...ca, extra: { ...ca.extra, task: 'Perfect Doom' } } })).json()).toEqual({ ca: [], duplicates: [] });
    await db.update(schema.events).set({ rules: {} }).where(eq(schema.events.id, eventId));
    const rows = await db.select().from(schema.caCompletions).where(eq(schema.caCompletions.teamId, teamId));
    expect(rows.filter((r) => r.caId === 'corrupted-gauntlet-speed-runner').map((r) => r.source)).toEqual(['dink-kill']);
    expect(rows).toHaveLength(3);
  });

  it('a CA completed in its bonus room pays the tier reward there, once (ca-04)', async () => {
    const db = handle!.db;
    const room = bonusRoom.id;
    const row = (await db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;
    await db.update(schema.teamState).set({ state: { ...row.state, currentRoom: room, currentRoomDone: false, visited: [...row.state.visited, room], pendingRewards: [] } }).where(eq(schema.teamState.teamId, teamId));
    await db.update(schema.events).set({ rules: { ca: { teamWindowSeconds: 0 } } }).where(eq(schema.events.id, eventId));
    const r = await app.inject({ method: 'POST', url: url(), payload: bonusPayload('in the bonus room') });
    expect(r.json()).toEqual({ ca: [bonusCa.id], duplicates: [], bonus: [bonusCa.id] });
    const view = (await app.inject({ method: 'GET', url: '/api/game', cookies: cookie })).json().view;
    expect(view.pendingRewards).toEqual([expect.objectContaining({ source: 'ca-bonus', ca: bonusCa.id, room })]);
    expect(view.rooms.find((x: { id: string }) => x.id === room).caBonus).toMatchObject({ caId: bonusCa.id, state: 'done' });
    expect(view.state.currentRoomDone).toBe(false); // the room's own task is untouched
    expect((await app.inject({ method: 'POST', url: url(), payload: bonusPayload('again in the bonus room') })).json()).toEqual({ ca: [bonusCa.id], duplicates: [] }); // counted, no second bonus
    await db.update(schema.events).set({ rules: {} }).where(eq(schema.events.id, eventId));
  });

  it('a cleared bonus room pays only for a CA right after the clearing drop (owner option B: ca.clearGraceSeconds)', async () => {
    const db = handle!.db;
    const room = bonusRoom.id;
    const row = (await db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;
    const cleared = { ...row.state, currentRoom: room, currentRoomDone: true, completed: [...row.state.completed, room], visited: [...row.state.visited, room], pendingRewards: [], ca: { ...row.state.ca, roomBonus: [] } };
    await db.update(schema.teamState).set({ state: cleared }).where(eq(schema.teamState.teamId, teamId));
    await db.update(schema.events).set({ rules: { ca: { teamWindowSeconds: 0 } } }).where(eq(schema.events.id, eventId));
    const clearingDrop = { eventId, teamId, userId: null, tileId: room, itemName: finishItem(bonusRoom), quantity: 1, source: 'dink' as const, status: 'counted' as const, tracker: 'room' as const };
    // the clearing drop is a minute old: the room is missed
    await db.insert(schema.drops).values({ ...clearingDrop, resolvedAt: new Date(Date.now() - 60_000) });
    expect((await app.inject({ method: 'POST', url: url(), payload: bonusPayload('late') })).json()).toEqual({ ca: [bonusCa.id], duplicates: [] });
    // the same kill's drop landed just now (the Dinks came in the other order): the bonus still pays
    await db.insert(schema.drops).values({ ...clearingDrop, resolvedAt: new Date() });
    expect((await app.inject({ method: 'POST', url: url(), payload: bonusPayload('same kill') })).json()).toEqual({ ca: [bonusCa.id], duplicates: [], bonus: [bonusCa.id] });
    await db.update(schema.events).set({ rules: {} }).where(eq(schema.events.id, eventId));
  });

  it('a kill counts for a kill task by the increase of the player\'s count, never the total (sys-09)', async () => {
    const db = handle!.db;
    const stateOf = async () => (await db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state;
    const before = await stateOf();
    // a Blood Contract on Zulrah stands in for any kill task: the router sends kills there first
    await db.update(schema.teamState).set({ state: { ...before, killSeen: {}, contract: { id: 'c-kill', task: killTask('Kill 8 Zulrah', 'Zulrah', 8), progress: {}, lockedRoom: null, by: 'rival' } } }).where(eq(schema.teamState.teamId, teamId));
    const zulrah = (count: number | undefined) => ({ type: 'KILL_COUNT', playerName: 'TheMatss', extra: { boss: 'Zulrah', ...(count === undefined ? {} : { count }) } });
    const post = async (body: object) => (await app.inject({ method: 'POST', url: url(), payload: body })).json();
    // the first message is 1 kill, whatever the total says
    expect(await post(zulrah(1500))).toMatchObject({ counted: [{ name: 'kill:Zulrah', quantity: 1, tracker: 'contract' }] });
    expect((await stateOf()).contract!.progress).toEqual({ 'kill:zulrah': 1 });
    // a Dink retry of the same message adds nothing
    expect((await post(zulrah(1500))).counted).toBeUndefined();
    // the next kill adds 1; a kill-count interval of 5 adds 5
    expect(await post(zulrah(1501))).toMatchObject({ counted: [{ quantity: 1 }] });
    expect(await post(zulrah(1506))).toMatchObject({ counted: [{ quantity: 5 }] });
    expect((await stateOf()).contract!.progress).toEqual({ 'kill:zulrah': 7 });
    // another boss: nothing counted, but its count is remembered so a later task never gets the kills in between
    expect((await post({ type: 'KILL_COUNT', playerName: 'TheMatss', extra: { boss: 'Vorkath', count: 12 } })).counted).toBeUndefined();
    const seen = (await stateOf()).killSeen;
    expect(Object.entries(seen).map(([k, v]) => [k.split('|')[1], v]).sort()).toEqual([['vorkath', 12], ['zulrah', 1506]]);
    expect((await db.select().from(schema.drops).where(eq(schema.drops.teamId, teamId))).filter((d) => d.itemName === 'kill:Zulrah').map((d) => [d.quantity, d.tracker, d.npc])).toEqual([[1, 'contract', 'Zulrah'], [1, 'contract', 'Zulrah'], [5, 'contract', 'Zulrah']]);
    await db.update(schema.teamState).set({ state: { ...(await stateOf()), contract: null } }).where(eq(schema.teamState.teamId, teamId));
  });

  it('NPC loot counts its kill too, under the same name and count as KILL_COUNT (owner 2026-11-19)', async () => {
    const db = handle!.db;
    const stateOf = async () => (await db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state;
    const before = await stateOf();
    await db.update(schema.teamState).set({ state: { ...before, killSeen: {}, contract: { id: 'c-loot', task: killTask('Kill Vorkath 125 times', 'Vorkath', 125), progress: {}, lockedRoom: null, by: 'rival' } } }).where(eq(schema.teamState.teamId, teamId));
    const post = async (body: object) => (await app.inject({ method: 'POST', url: url(), payload: body })).json();
    const drop = (killCount: number | undefined, item: string, category = 'NPC') => ({ type: 'LOOT', playerName: 'TheMatss', extra: { source: 'Vorkath', category, npcId: 8061, ...(killCount === undefined ? {} : { killCount }), items: [{ id: 1, name: item, quantity: 2, priceEach: 1 }] } });
    const done = async () => (await stateOf()).contract!.progress;
    // loot only (no Kill Count notifier): the first message counts 1, each higher count its increase
    expect(await post(drop(300, 'Blue dragonhide'))).toMatchObject({ counted: [{ name: 'kill:Vorkath', quantity: 1, tracker: 'contract' }], ignored: ['Blue dragonhide'] });
    expect(await post(drop(301, 'Superior dragon bones'))).toMatchObject({ counted: [{ quantity: 1 }] });
    // both messages of one kill, either order: counted once
    expect(await post({ type: 'KILL_COUNT', playerName: 'TheMatss', extra: { boss: 'Vorkath', count: 302 } })).toMatchObject({ counted: [{ name: 'kill:Vorkath', quantity: 1 }] });
    expect((await post(drop(302, 'Rune kiteshield'))).counted).toEqual([]);
    expect(await post(drop(303, 'Dragon bolts (unf)'))).toMatchObject({ counted: [{ quantity: 1 }] });
    expect((await post({ type: 'KILL_COUNT', playerName: 'TheMatss', extra: { boss: 'Vorkath', count: 303 } })).counted).toBeUndefined();
    // loot that names no count, or that no NPC dropped, is only its items
    expect((await post(drop(undefined, 'Coins'))).counted).toEqual([]);
    expect((await post(drop(310, 'Grapes', 'EVENT'))).counted).toEqual([]);
    expect(await done()).toEqual({ 'kill:vorkath': 4 });
    await db.update(schema.teamState).set({ state: { ...(await stateOf()), contract: null } }).where(eq(schema.teamState.teamId, teamId));
  });

  it('the Corrupted Gauntlet counts from its completion line only: chest loot never does, since a death opens the chest too (Dink adds 1 per chest)', async () => {
    const db = handle!.db;
    const stateOf = async () => (await db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state;
    const before = await stateOf();
    await db.update(schema.teamState).set({ state: { ...before, killSeen: {}, contract: { id: 'c-cg', task: killTask('Complete 25 Corrupted Gauntlets', 'Corrupted Gauntlet', 25), progress: {}, lockedRoom: null, by: 'rival' } } }).where(eq(schema.teamState.teamId, teamId));
    const post = async (body: object) => (await app.inject({ method: 'POST', url: url(), payload: body })).json();
    const chest = (killCount: number, item: string) => ({ type: 'LOOT', playerName: 'TheMatss', extra: { source: 'Corrupted Gauntlet', category: 'EVENT', killCount, items: [{ id: 23962, name: item, quantity: 8, priceEach: 1 }] } });
    const completion = (count: number) => ({ type: 'KILL_COUNT', playerName: 'TheMatss', extra: { boss: 'Corrupted Hunllef', count, gameMessage: `Your Corrupted Gauntlet completion count is: ${count}.` } });
    // a real completion: the game's line counts (named as the loot names it), its chest adds nothing
    expect(await post(completion(523))).toMatchObject({ counted: [{ name: 'kill:Corrupted Gauntlet', quantity: 1, tracker: 'contract' }] });
    expect((await post(chest(523, 'Crystal shard'))).counted).toEqual([]);
    // a death a few minutes later: the chest opens, Dink reports one more — not a completion
    expect((await post(chest(524, 'Silver bar'))).counted).toEqual([]);
    expect(await post(completion(524))).toMatchObject({ counted: [{ quantity: 1 }] });
    expect((await stateOf()).contract!.progress).toEqual({ 'kill:corrupted gauntlet': 2 });
    await db.update(schema.teamState).set({ state: { ...(await stateOf()), contract: null } }).where(eq(schema.teamState.teamId, teamId));
  });

  it('ignores drops outside the event window', async () => {
    await handle!.db.update(schema.events).set({ endsAt: new Date(Date.now() - 1000) }).where(eq(schema.events.id, eventId));
    expect((await app.inject({ method: 'POST', url: url(), payload: loot })).json()).toEqual({ ignored: 'outside the event window' });
    expect((await app.inject({ method: 'POST', url: url(), payload: ca })).json()).toEqual({ ignored: 'outside the event window' });
    expect((await app.inject({ method: 'POST', url: url(), payload: kill })).json()).toEqual({ ignored: 'outside the event window' });
    await handle!.db.update(schema.events).set({ endsAt: null, startsAt: new Date(Date.now() + 60_000) }).where(eq(schema.events.id, eventId));
    expect((await app.inject({ method: 'POST', url: url(), payload: loot })).json()).toEqual({ ignored: 'outside the event window' });
  });
});
