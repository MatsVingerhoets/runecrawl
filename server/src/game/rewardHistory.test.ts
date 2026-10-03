import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq, inArray } from 'drizzle-orm';
import { DEFAULT_RULES } from '@runecrawl/shared';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { poolStatsFrom, rewardsCsv, type AdminRewardRow } from './rewardHistory.js';

// reward-07: own-team history, admin table + filters + stats + CSV. Integration part self-skips without DATABASE_*.
const handle: DbHandle | null = await initDb();

const ids: Record<string, Identity> = {
  boss: { sub: 'rh-boss', username: 'rhboss', displayName: null, roles: ['user', 'admin'], idToken: null, keycloakSessionId: null },
  a: { sub: 'rh-a', username: 'rhalice', displayName: 'Alice', roles: ['user'], idToken: null, keycloakSessionId: null },
  b: { sub: 'rh-b', username: 'rhbob', displayName: null, roles: ['user'], idToken: null, keycloakSessionId: null },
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

describe('reward history (pure)', () => {
  it('pool stats compare observed shares with the configured weights', () => {
    const stats = poolStatsFrom(
      [
        { pool: 'buff', rarity: 'common', count: 3 },
        { pool: 'buff', rarity: 'rare', count: 1 },
        { pool: null, rarity: 'common', count: 5 },
      ],
      DEFAULT_RULES,
    );
    const buff = stats.find((s) => s.pool === 'buff')!;
    expect(buff.total).toBe(4);
    expect(buff.rarities.find((r) => r.rarity === 'common')).toMatchObject({ count: 3, observed: 0.75 });
    const w = DEFAULT_RULES.rewards.pools.buff.rarityWeights;
    const sum = w.common + w.uncommon + w.rare + w.legendary;
    expect(buff.rarities.find((r) => r.rarity === 'rare')!.expected).toBeCloseTo(w.rare / sum);
    expect(stats.find((s) => s.pool === 'sabotage')!.total).toBe(0); // no rows → zero shares, not NaN
    expect(stats.find((s) => s.pool === 'sabotage')!.rarities[0]!.observed).toBe(0);
  });

  it('CSV quotes cells with commas or quotes and joins items with semicolons', () => {
    const row: AdminRewardRow = {
      id: 'x', at: '2026-10-03T10:00:00.000Z', source: 'monster', pool: 'buff', rarity: 'rare', items: [{ item: 'shield', rarity: 'rare' }, { item: 'lucky-coin', rarity: 'common' }],
      offered: null, modifiers: ['greedy-hands'], auto: false, room: 'r1', by: 'Team "A", Inc', teamId: 't', team: 'Gold, the team', rerolled: [{ from: ['shield'], to: ['mimic-lure'] }],
    };
    const csv = rewardsCsv([row]);
    const lines = csv.split('\r\n');
    expect(lines[0]).toBe('at,team,by,source,pool,rarity,items,offered,rerolled,modifiers,auto,room');
    expect(lines[1]).toBe('2026-10-03T10:00:00.000Z,"Gold, the team","Team ""A"", Inc",monster,buff,rare,shield;lucky-coin,,shield>mimic-lure,greedy-hands,no,r1');
  });
});

describe.skipIf(!handle)('reward history API', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  const cookies: Record<string, Record<string, string>> = {};
  const userIds: Record<string, string> = {};
  let pausedEvents: string[] = [];
  let eventId = '';
  let teamA = '';
  let teamB = '';

  const login = async (who: string) => {
    const start = await app.inject({ method: 'GET', url: '/api/auth/login' });
    const cb = await app.inject({ method: 'GET', url: `/api/auth/callback?code=${who}&state=st`, cookies: { rc_login: start.cookies.find((c) => c.name === 'rc_login')!.value } });
    cookies[who] = { [SESSION_COOKIE]: cb.cookies.find((c) => c.name === SESSION_COOKIE)!.value };
    userIds[who] = (await handle!.db.query.users.findFirst({ where: eq(schema.users.keycloakSub, ids[who]!.sub) }))!.id;
  };
  const get = (who: string, url: string) => app.inject({ method: 'GET', url, cookies: cookies[who] });

  beforeAll(async () => {
    const db = handle!.db;
    pausedEvents = (await db.update(schema.events).set({ status: 'draft' }).where(eq(schema.events.status, 'running')).returning({ id: schema.events.id })).map((r) => r.id);
    app = await buildApp({ db: handle, auth: provider });
    await app.ready();
    for (const who of Object.keys(ids)) await login(who);
    const [ev] = await db.insert(schema.events).values({ name: 'history test', boardId: placeholderBoard.id, status: 'running', startsAt: new Date(Date.now() - 1000) }).returning();
    eventId = ev!.id;
    const [a] = await db.insert(schema.teams).values({ eventId, name: 'Gold', color: '#cc3' }).returning();
    const [b] = await db.insert(schema.teams).values({ eventId, name: 'Blue', color: '#33c' }).returning();
    teamA = a!.id;
    teamB = b!.id;
    await db.insert(schema.teamMembers).values([{ teamId: teamA, userId: userIds.a! }, { teamId: teamB, userId: userIds.b! }]);
  });

  afterAll(async () => {
    const db = handle!.db;
    if (eventId) await db.delete(schema.events).where(eq(schema.events.id, eventId));
    for (const id of pausedEvents) await db.update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    await db.delete(schema.users).where(inArray(schema.users.keycloakSub, Object.values(ids).map((i) => i.sub)));
    await app.close();
  });

  it('shows an empty history and an empty admin table before any reward', async () => {
    expect((await get('a', '/api/game/rewards/history')).json()).toEqual({ rows: [] });
    const r = await get('boss', `/api/admin/events/${eventId}/rewards`);
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ rows: [], total: 0, page: 1, pageSize: 50 });
    expect(r.json().stats).toHaveLength(3);
  });

  it('a player sees only their own team, whatever the query says; the admin sees, filters and exports everything', async () => {
    const db = handle!.db;
    const t0 = Date.now() - 60_000;
    const at = (s: number) => new Date(t0 + s * 1000);
    await db.insert(schema.rewardLog).values([
      { eventId, teamId: teamA, userId: userIds.a!, source: 'monster', pool: 'buff', rarity: 'rare', items: [{ item: 'shield', rarity: 'rare' }], modifiers: [], auto: false, pendingId: 'pa1', room: 'r1', createdAt: at(1) },
      { eventId, teamId: teamA, userId: null, source: 'monster', pool: 'sabotage', rarity: 'common', items: [{ item: 'smoke-bomb', rarity: 'common' }], modifiers: [], auto: true, pendingId: 'pa2', room: 'r2', createdAt: at(2) },
      { eventId, teamId: teamA, userId: null, source: 'key', pool: null, rarity: 'common', items: [{ item: 'bronze-key', rarity: 'common' }], modifiers: [], auto: false, pendingId: null, room: 'r2', createdAt: at(3) },
      { eventId, teamId: teamB, userId: userIds.b!, source: 'boss', pool: 'buff', rarity: 'legendary', items: [{ item: 'ancient-compass', rarity: 'legendary' }], modifiers: [], auto: false, pendingId: 'pb1', room: 'sewers-boss', createdAt: at(4) },
    ]);
    // a Lucky Coin reroll on A's first offer: the admin sees what was replaced, the player only the final item
    await db.insert(schema.itemEvents).values({ eventId, teamId: teamA, userId: userIds.a!, item: 'lucky-coin', target: {}, outcome: 'applied', detail: { reroll: { from: ['mimic-lure'], to: ['shield'], pending: 'pa1' } }, createdAt: at(1) });

    const mine = (await get('a', `/api/game/rewards/history?team=${teamB}&limit=10`)).json().rows as { source: string; by: string | null; auto: boolean; items: { item: string }[] }[];
    expect(mine.map((r) => r.source)).toEqual(['key', 'monster', 'monster']); // newest first, no Blue row
    expect(mine.every((r) => r.items[0]!.item !== 'ancient-compass')).toBe(true);
    expect(mine[1]).toMatchObject({ auto: true, by: null }); // auto-resolved: no member name
    expect(mine[2]).toMatchObject({ by: 'Alice', items: [{ item: 'shield' }] });
    expect((await get('b', '/api/game/rewards/history')).json().rows).toHaveLength(1);

    expect((await get('a', `/api/admin/events/${eventId}/rewards`)).statusCode).toBe(403);
    expect((await app.inject({ method: 'GET', url: `/api/admin/events/${eventId}/rewards.csv` })).statusCode).toBe(401);

    const all = (await get('boss', `/api/admin/events/${eventId}/rewards`)).json();
    expect(all.total).toBe(4);
    expect(all.rows.map((r: { team: string }) => r.team)).toEqual(['Blue', 'Gold', 'Gold', 'Gold']);
    expect(all.rows[3]).toMatchObject({ by: 'Alice', rerolled: [{ from: ['mimic-lure'], to: ['shield'] }] });
    expect(all.stats.find((s: { pool: string }) => s.pool === 'buff')).toMatchObject({ total: 1 }); // the boss row's rarity is fixed, not rolled: excluded

    const byTeam = (await get('boss', `/api/admin/events/${eventId}/rewards?team=${teamB}`)).json();
    expect(byTeam.rows.map((r: { teamId: string }) => r.teamId)).toEqual([teamB]);
    expect((await get('boss', `/api/admin/events/${eventId}/rewards?source=key`)).json().rows.map((r: { source: string }) => r.source)).toEqual(['key']);
    expect((await get('boss', `/api/admin/events/${eventId}/rewards?pool=sabotage`)).json().total).toBe(1);
    expect((await get('boss', `/api/admin/events/${eventId}/rewards?rarity=legendary`)).json().rows[0].items[0].item).toBe('ancient-compass');
    expect((await get('boss', `/api/admin/events/${eventId}/rewards?rarity=mythic`)).json().total).toBe(4); // unknown value → filter dropped
    const paged = (await get('boss', `/api/admin/events/${eventId}/rewards?page=2&pageSize=3`)).json();
    expect(paged).toMatchObject({ total: 4, page: 2, pageSize: 3 });
    expect(paged.rows).toHaveLength(1);

    const csv = await get('boss', `/api/admin/events/${eventId}/rewards.csv?team=${teamA}`);
    expect(csv.statusCode).toBe(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    const lines = csv.body.trim().split('\r\n');
    expect(lines).toHaveLength(4);
    expect(lines[3]).toContain('mimic-lure>shield');
  });
});
