import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { buildApp } from '../app.js';
import { SESSION_COOKIE } from '../auth/plugin.js';
import type { AuthProvider, Identity } from '../auth/provider.js';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { firstTaskNeighbour } from './boards/probe.js';

// Integration test (self-skips without DATABASE_*): a Monster Room completed through Dink offers its reward (reward-02).
const handle: DbHandle | null = await initDb();

const player: Identity = { sub: 'reward-p1', username: 'rewardp1', displayName: 'Rew Ard', roles: ['user'], idToken: null, keycloakSessionId: null };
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

describe.skipIf(!handle)('pending rewards', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let eventId = '';
  let teamId = '';
  let token = '';
  let cookie: Record<string, string> = {};
  let pausedEvents: string[] = [];
  const firstCell = firstTaskNeighbour(placeholderBoard);
  const dink = (items: { name: string; quantity: number; priceEach?: number }[], killCount: number) => app.inject({ method: 'POST', url: `/api/dink/${token}`, payload: { type: 'LOOT', playerName: 'Rew Ard', extra: { items, killCount } } });
  const game = async () => (await app.inject({ method: 'GET', url: '/api/game', cookies: cookie })).json();
  const post = (url: string, payload: Record<string, unknown> = {}) => app.inject({ method: 'POST', url, cookies: cookie, payload });
  const logRows = () => handle!.db.select().from(schema.rewardLog).where(eq(schema.rewardLog.teamId, teamId)).orderBy(schema.rewardLog.createdAt);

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
    await db.update(schema.users).set({ rsn: 'Rew Ard' }).where(eq(schema.users.id, user.id));
    const [ev] = await db.insert(schema.events).values({ name: 'reward test', boardId: placeholderBoard.id, status: 'running', startsAt: new Date(Date.now() - 1000), rules: { rewards: { keyDropChance: 0 }, crypt: { fragmentChance: 0 } } }).returning();
    eventId = ev!.id;
    const [team] = await db.insert(schema.teams).values({ eventId, name: 'Gold', color: '#cc3' }).returning();
    teamId = team!.id;
    await db.insert(schema.teamMembers).values({ teamId, userId: user.id });
    expect((await post('/api/game/move', { to: firstCell })).statusCode).toBe(200);
  });

  afterAll(async () => {
    const db = handle!.db;
    for (const id of pausedEvents) await db.update(schema.events).set({ status: 'running' }).where(eq(schema.events.id, id));
    if (eventId) await db.delete(schema.events).where(eq(schema.events.id, eventId));
    await db.delete(schema.users).where(eq(schema.users.keycloakSub, player.sub));
    await app.close();
  });

  it('completing a Monster Room via Dink creates one choose-pool offer that survives a reload', async () => {
    const r = await dink([{ name: 'Bones', quantity: 3 }], 1);
    expect(r.json()).toMatchObject({ roomDone: true, reward: true });
    const view = (await game()).view;
    expect(view.pendingRewards).toHaveLength(1);
    expect(view.pendingRewards[0]).toMatchObject({ source: 'monster', stage: 'choose-pool', room: firstCell, items: [] });
    expect(Object.keys(view.state.inventory)).toEqual([]); // keyDropChance 0: no key
    // a second drop in a done room earns nothing more
    expect((await dink([{ name: 'Bones', quantity: 1 }], 2)).json()).toMatchObject({ counted: [], reward: false });
    expect((await game()).view.pendingRewards).toHaveLength(1);
  });

  it('choose-pool → offer → accept puts the item in the inventory and writes one reward_log row; the first answer wins', async () => {
    const id = (await game()).view.pendingRewards[0].id as string;
    expect((await post(`/api/game/rewards/${id}/accept`)).statusCode).toBe(400); // choose a pool first
    expect((await post(`/api/game/rewards/${id}/choose-pool`, { pool: 'treasure' })).statusCode).toBe(400);
    const chosen = await post(`/api/game/rewards/${id}/choose-pool`, { pool: 'sabotage' });
    expect(chosen.statusCode).toBe(200);
    const offer = chosen.json().pending;
    expect(offer).toMatchObject({ id, stage: 'offer', pool: 'sabotage', mode: 'all' });
    expect(offer.items).toHaveLength(1);
    expect((await game()).view.pendingRewards[0]).toEqual(offer); // a reload shows the same offer, no re-roll
    expect((await post(`/api/game/rewards/${id}/choose-pool`, { pool: 'buff' })).statusCode).toBe(409); // a teammate answered first

    // reward-04: a Lucky Coin rerolls the offer; without one the reroll is refused
    expect((await post(`/api/game/rewards/${id}/reroll`)).json()).toEqual({ error: 'no Lucky Coin to spend' });
    const row = (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;
    await handle!.db.update(schema.teamState).set({ state: { ...row.state, inventory: { ...row.state.inventory, 'lucky-coin': 1 } } }).where(eq(schema.teamState.teamId, teamId));
    const rerolled = await post(`/api/game/rewards/${id}/reroll`);
    expect(rerolled.statusCode).toBe(200);
    expect(rerolled.json().replaced).toEqual([offer.items[0].item]);
    expect(rerolled.json().pending).toMatchObject({ id, stage: 'offer', pool: 'sabotage', rerolls: 1 });
    const offer2 = rerolled.json().pending;
    expect((await game()).view.state.inventory['lucky-coin'] ?? 0).toBe(0);
    expect((await game()).view.pendingRewards[0]).toEqual(offer2);
    const uses = await handle!.db.select().from(schema.itemEvents).where(eq(schema.itemEvents.teamId, teamId));
    expect(uses).toHaveLength(1);
    expect(uses[0]).toMatchObject({ item: 'lucky-coin', outcome: 'applied', detail: { reroll: { from: [offer.items[0].item], to: [offer2.items[0].item], pending: id } } });
    expect((await game()).view.feed.some((e: { text: string }) => e.text.includes('rerolled a reward'))).toBe(true);
    offer.items = offer2.items; // the rest of the flow takes the rerolled offer

    const [a, b] = await Promise.all([post(`/api/game/rewards/${id}/accept`), post(`/api/game/rewards/${id}/accept`)]);
    expect([a.statusCode, b.statusCode].sort()).toEqual([200, 409]);
    const winner = a.statusCode === 200 ? a : b;
    expect(winner.json().granted).toEqual([offer.items[0].item]);
    const view = (await game()).view;
    expect(view.state.inventory[offer.items[0].item]).toBe(1); // granted once
    expect(view.pendingRewards).toEqual([]);
    const rows = await logRows();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ source: 'monster', pool: 'sabotage', rarity: offer.items[0].rarity, items: offer.items, auto: false, pendingId: id, room: firstCell });
    expect(rows[0]!.userId).toBeTruthy();
    expect(view.feed.some((e: { kind: string; text: string }) => e.kind === 'reward' && e.text.startsWith('Rew Ard took'))).toBe(true);
  });

  it('keyDropChance 1 adds a Vault Rune with the offer (the vault still shut); leaving the room auto-resolves with the auto pool and logs auto: true', async () => {
    await handle!.db.update(schema.events).set({ rules: { rewards: { keyDropChance: 1, vaultRuneChance: 1 }, crypt: { fragmentChance: 0 } } }).where(eq(schema.events.id, eventId));
    const before = (await game()).view;
    const next = before.state.moves.find((m: { to: string; blocked?: string }) => !m.blocked && placeholderBoard.rooms[m.to]?.task && m.to !== firstCell)?.to as string;
    expect(next).toBeTruthy();
    expect((await post('/api/game/move', { to: next })).statusCode).toBe(200);
    const req = placeholderBoard.rooms[next]!.task!.options[0]![0]!;
    const r = await dink([{ name: req.items[0]!, quantity: req.count }], 3);
    expect(r.json()).toMatchObject({ roomDone: true, reward: true });
    const mid = (await game()).view;
    expect(mid.pendingRewards).toHaveLength(1);
    const keys = Object.keys(mid.state.inventory).filter((k) => k.startsWith('rune:'));
    expect(keys).toHaveLength(1);
    expect((await logRows()).filter((row) => row.source === 'key')).toHaveLength(1);

    // walk back: the offer resolves itself before the move is saved
    expect((await post('/api/game/move', { to: firstCell })).statusCode).toBe(200);
    const after = (await game()).view;
    expect(after.pendingRewards).toEqual([]);
    const auto = (await logRows()).find((row) => row.auto);
    expect(auto).toMatchObject({ source: 'monster', pool: 'buff', room: next, userId: null });
    expect(after.state.inventory[auto!.items[0]!.item]).toBeGreaterThanOrEqual(1);
    expect(after.feed.some((e: { kind: string; text: string }) => e.kind === 'reward' && e.text.includes('left before choosing'))).toBe(true);
    expect(await handle!.db.select().from(schema.rewardLog).where(and(eq(schema.rewardLog.teamId, teamId), eq(schema.rewardLog.auto, true)))).toHaveLength(1);
  });

  it('crypt-01: Monster Rooms of a crypt labyrinth drop Bone Fragments; the last one forges the Bone Rune, logged and in the feed', async () => {
    await handle!.db.update(schema.events).set({ rules: { rewards: { keyDropChance: 0 }, crypt: { fragmentChance: 1, fragmentsPerKey: 2 } } }).where(eq(schema.events.id, eventId));
    // places the team in an untouched Monster Room of labyrinth 1 (a crypt labyrinth) and completes it through Dink
    const clearNext = async (kc: number) => {
      const row = (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;
      const lab = placeholderBoard.labyrinths[0]!.id;
      const room = Object.values(placeholderBoard.rooms).find((r) => r.labyrinth === lab && r.kind === 'task' && !row.state.completed.includes(r.id) && !row.state.visited.includes(r.id))!;
      const state = { ...row.state, currentRoom: room.id, currentRoomDone: false, progress: {}, visited: [...row.state.visited, room.id] };
      await handle!.db.update(schema.teamState).set({ state }).where(eq(schema.teamState.teamId, teamId));
      const req = room.task!.options[0]![0]!;
      expect((await dink([{ name: req.items[0]!, quantity: req.count }], kc)).json()).toMatchObject({ roomDone: true });
      return (await game()).view;
    };
    const one = await clearNext(4);
    expect(one.state.inventory['bone-fragment']).toBe(1);
    const two = await clearNext(5);
    expect(two.state.inventory['bone-fragment']).toBeUndefined();
    expect(two.state.inventory['rune:bone']).toBe(1);
    const bone = (await logRows()).filter((row) => row.source === 'bone').map((row) => row.items[0]!.item);
    expect(bone).toEqual(['bone-fragment', 'rune:bone']);
    expect(two.feed.some((e: { kind: string; text: string }) => e.kind === 'reward' && e.text.includes('forged the Bone Rune'))).toBe(true);
    const three = await clearNext(6); // holding the key: no more fragments
    expect(three.state.inventory['rune:bone']).toBe(1);
    expect(three.state.inventory['bone-fragment']).toBeUndefined();
  });

  it("crypt-03: with the Forager's Pouch, off-task Dink drops fill it (a retry does not), and a full pouch offers a Monster reward", async () => {
    await handle!.db.update(schema.events).set({ rules: { rewards: { keyDropChance: 0 }, crypt: { fragmentChance: 0, pouchSize: 3 } } }).where(eq(schema.events.id, eventId));
    const row = (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!;
    await handle!.db.update(schema.teamState).set({ state: { ...row.state, relics: ['foragers-pouch'], pouch: 0, pendingRewards: [] } }).where(eq(schema.teamState.teamId, teamId));
    const pouchOf = async () => ((await game()).view.activeEffects as { id: string; progress?: number }[]).find((e) => e.id === 'relic:foragers-pouch')?.progress;
    // Dink's GE price per unit: only lines worth 100k+ (price × quantity) count
    await dink([{ name: 'Coins', quantity: 150_000, priceEach: 1 }, { name: 'Abyssal whip', quantity: 1, priceEach: 1_500_000 }, { name: 'Air rune', quantity: 30, priceEach: 4 }, { name: 'Bones', quantity: 1 }], 10);
    expect(await pouchOf()).toBe(2);
    await dink([{ name: 'Coins', quantity: 150_000, priceEach: 1 }, { name: 'Abyssal whip', quantity: 1, priceEach: 1_500_000 }, { name: 'Air rune', quantity: 30, priceEach: 4 }, { name: 'Bones', quantity: 1 }], 10); // the same body again: a Dink retry
    expect(await pouchOf()).toBe(2);
    const r = await dink([{ name: 'Dragon med helm', quantity: 1, priceEach: 100_000 }], 11);
    expect(r.json()).toMatchObject({ reward: true });
    const view = (await game()).view;
    expect(await pouchOf()).toBe(0);
    expect(view.pendingRewards).toEqual([expect.objectContaining({ source: 'pouch', stage: 'choose-pool' })]);
    const id = view.pendingRewards[0].id as string;
    expect((await post(`/api/game/rewards/${id}/choose-pool`, { pool: 'buff' })).statusCode).toBe(200);
    expect((await post(`/api/game/rewards/${id}/accept`)).statusCode).toBe(200);
    expect((await logRows()).filter((x) => x.source === 'pouch')).toHaveLength(1);
    expect((await game()).view.feed.some((e: { text: string }) => e.text.startsWith("The Forager's Pouch was full"))).toBe(true);
  });
});
