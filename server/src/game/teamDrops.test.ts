import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq, inArray } from 'drizzle-orm';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { firstTaskNeighbour } from './boards/probe.js';

// team-panel-01: the team panel's drop list is the own team's only, filtered by rules.dropFeed. Self-skips without DATABASE_*.
const handle: DbHandle | null = await initDb();

const ids: Record<string, Identity> = {
  a: { sub: 'td-a', username: 'tdalice', displayName: 'Alice', roles: ['user'], idToken: null, keycloakSessionId: null },
  b: { sub: 'td-b', username: 'tdbob', displayName: 'Bob', roles: ['user'], idToken: null, keycloakSessionId: null },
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

describe.skipIf(!handle)('team panel drops', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  const cookies: Record<string, Record<string, string>> = {};
  const userIds: Record<string, string> = {};
  let pausedEvents: string[] = [];
  let eventId = '';
  let teamA = '';
  let teamB = '';
  let token = '';
  const bossRoom = Object.values(placeholderBoard.rooms).find((r) => r.kind === 'boss')!.id;
  const firstCell = firstTaskNeighbour(placeholderBoard);

  const login = async (who: string) => {
    const start = await app.inject({ method: 'GET', url: '/api/auth/login' });
    const cb = await app.inject({ method: 'GET', url: `/api/auth/callback?code=${who}&state=st`, cookies: { rc_login: start.cookies.find((c) => c.name === 'rc_login')!.value } });
    cookies[who] = { [SESSION_COOKIE]: cb.cookies.find((c) => c.name === SESSION_COOKIE)!.value };
    userIds[who] = (await handle!.db.query.users.findFirst({ where: eq(schema.users.keycloakSub, ids[who]!.sub) }))!.id;
  };
  const drops = async (who: string) => ((await app.inject({ method: 'GET', url: '/api/game', cookies: cookies[who] })).json().view.recentDrops as { visible: number; drops: { itemName: string; playerName: string; sourceName: string; rarity: string }[] });
  const setRules = (rules: Record<string, unknown>) => handle!.db.update(schema.events).set({ rules }).where(eq(schema.events.id, eventId));

  beforeAll(async () => {
    const db = handle!.db;
    pausedEvents = (await db.update(schema.events).set({ status: 'draft' }).where(eq(schema.events.status, 'running')).returning({ id: schema.events.id })).map((r) => r.id);
    app = await buildApp({ db: handle, auth: provider });
    await app.ready();
    for (const who of Object.keys(ids)) await login(who);
    token = (await db.query.users.findFirst({ where: eq(schema.users.id, userIds.a!) }))!.dinkToken;
    await db.update(schema.users).set({ rsn: 'Alice RSN' }).where(eq(schema.users.id, userIds.a!));
    const [ev] = await db.insert(schema.events).values({ name: 'team drops test', boardId: placeholderBoard.id, status: 'running', startsAt: new Date(Date.now() - 1000), rules: { rewards: { keyDropChance: 0 } } }).returning();
    eventId = ev!.id;
    const [a] = await db.insert(schema.teams).values({ eventId, name: 'Gold', color: '#cc3' }).returning();
    const [b] = await db.insert(schema.teams).values({ eventId, name: 'Blue', color: '#33c' }).returning();
    teamA = a!.id;
    teamB = b!.id;
    await db.insert(schema.teamMembers).values([{ teamId: teamA, userId: userIds.a! }, { teamId: teamB, userId: userIds.b! }]);
    const t0 = Date.now() - 600_000;
    const at = (s: number) => new Date(t0 + s * 1000);
    await db.insert(schema.drops).values([
      { eventId, teamId: teamA, userId: userIds.a!, tileId: firstCell, itemName: 'Bones', quantity: 2, source: 'dink', status: 'counted', npc: 'Ghoul', createdAt: at(1), resolvedAt: at(1) },
      { eventId, teamId: teamA, userId: userIds.a!, tileId: bossRoom, itemName: "Osmumten's fang", quantity: 1, source: 'dink', status: 'counted', npc: 'Tombs of Amascut', createdAt: at(2), resolvedAt: at(2) },
      { eventId, teamId: teamA, userId: userIds.a!, tileId: firstCell, itemName: 'Coins', quantity: 500, source: 'dink', status: 'ignored', npc: 'Ghoul', createdAt: at(3), resolvedAt: at(3) },
      { eventId, teamId: teamA, userId: userIds.a!, tileId: firstCell, itemName: 'Undone thing', quantity: 1, source: 'dink', status: 'undone', createdAt: at(4), resolvedAt: at(4) },
      { eventId, teamId: teamB, userId: userIds.b!, tileId: bossRoom, itemName: 'Blue unique', quantity: 1, source: 'dink', status: 'counted', npc: 'Tombs of Amascut', createdAt: at(5), resolvedAt: at(5) },
    ]);
  });

  afterAll(async () => {
    const db = handle!.db;
    if (eventId) await db.delete(schema.events).where(eq(schema.events.id, eventId));
    for (const id of pausedEvents) await db.update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    await db.delete(schema.users).where(inArray(schema.users.keycloakSub, Object.values(ids).map((i) => i.sub)));
    await app.close();
  });

  it('lists only the own team, newest first, by default without ignored or undone rows', async () => {
    const mine = await drops('a');
    expect(mine.visible).toBe(6);
    expect(mine.drops.map((d) => d.itemName)).toEqual(["Osmumten's fang", 'Bones']);
    expect(mine.drops[0]).toMatchObject({ playerName: 'Alice RSN', sourceName: 'Tombs of Amascut', rarity: 'unique' });
    expect(mine.drops[1]).toMatchObject({ sourceName: 'Ghoul', rarity: 'tracked' });
    const theirs = await drops('b');
    expect(theirs.drops.map((d) => d.itemName)).toEqual(['Blue unique']); // never Gold's rows, never Gold's view
  });

  it('follows rules.dropFeed: uniques only, common drops, visible count', async () => {
    await setRules({ rewards: { keyDropChance: 0 }, dropFeed: { showUniquesOnly: true } });
    expect((await drops('a')).drops.map((d) => d.itemName)).toEqual(["Osmumten's fang"]);
    await setRules({ rewards: { keyDropChance: 0 }, dropFeed: { showCommonDrops: true, maxVisible: 2 } });
    const withCommon = await drops('a');
    expect(withCommon.visible).toBe(2);
    expect(withCommon.drops.map((d) => d.rarity)).toEqual(['common', 'unique', 'tracked']);
    await setRules({ rewards: { keyDropChance: 0 }, dropFeed: { showTaskRelevant: false } });
    expect((await drops('a')).drops.map((d) => d.rarity)).toEqual(['unique']);
  });

  it('a Dink drop keeps its source and, when common drops are shown, the items no task wanted', async () => {
    await setRules({ rewards: { keyDropChance: 0 }, dropFeed: { showCommonDrops: true } });
    expect((await app.inject({ method: 'POST', url: '/api/game/move', cookies: cookies.a, payload: { to: firstCell } })).statusCode).toBe(200);
    const r = await app.inject({ method: 'POST', url: `/api/dink/${token}`, payload: { type: 'LOOT', playerName: 'Alice RSN', extra: { items: [{ name: 'Bones', quantity: 1 }, { name: 'Coins', quantity: 120 }], source: 'Ghoul', killCount: 7 } } });
    expect(r.json().counted.map((c: { name: string }) => c.name)).toEqual(['Bones']);
    const mine = await drops('a');
    // the two rows of one webhook share a timestamp, so their order is not meaningful: compare as a set
    expect(mine.drops.slice(0, 2).map((d) => [d.itemName, d.sourceName, d.rarity]).sort()).toEqual([['Bones', 'Ghoul', 'tracked'], ['Coins', 'Ghoul', 'common']]);
  });
});
