import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, killTask, type TeamState } from '@runecrawl/shared';
import { clearContract } from '../../admin/service.js';
import { recordKill } from '../../dink/service.js';
import { feedForTeam } from '../feed.js';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { firstTaskNeighbour } from '../boards/probe.js';
import { viewForTeam, type GameContext } from '../service.js';
import { contractOffer, useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const lab = board.labyrinths[0]!;
const t1 = firstTaskNeighbour(board);

/** contract-02: the offer and the cast of a Blood Contract through the item pipeline. */
describe.skipIf(!handle)('blood contract: offer and cast', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let green: GameContext;
  let blue: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'contract-02 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = async (name: string) => (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team('Red'), rules: DEFAULT_RULES };
    green = { event, board, team: await team('Green'), rules: DEFAULT_RULES };
    blue = { event, board, team: await team('Blue'), rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (teamId: string, extra: Partial<TeamState>) => {
    const state = { ...initialState(board), ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async (teamId: string) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state as TeamState;
  const offerOf = async (ctx: GameContext) => { const r = await contractOffer(handle!.db, ctx); if (!r.ok) throw new Error(r.reason); return r.view.state.contractOffer!; };
  const cast = (ctx: GameContext, task: string, team: string) => useItem(handle!.db, ctx, { userId: null, item: 'blood-contract', target: { team, task } });
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put(red.team.id, { currentRoom: t1, currentRoomDone: false, visited: [lab.entry, t1], inventory: { 'blood-contract': 1 } });
    await put(green.team.id, { currentRoom: t1, currentRoomDone: false, visited: [lab.entry, t1], progress: { bones: 2 } });
    await put(blue.team.id, { currentRoom: t1, currentRoomDone: false, visited: [lab.entry, t1], inventory: { 'blood-contract': 1 } });
  });

  it('offers three different tasks of about 90 minutes, and the same three on every refresh', async () => {
    const first = await offerOf(red);
    expect(first).toHaveLength(3);
    expect(new Set(first.map((c) => c.id)).size).toBe(3);
    for (const c of first) { expect(c.minutes).toBeGreaterThanOrEqual(75); expect(c.minutes).toBeLessThanOrEqual(105); expect(c.title).toMatch(/\d/); }
    expect(await offerOf(red)).toEqual(first);
    expect((await viewForTeam(handle!.db, red)).state.contractOffer).toEqual(first);
    expect((await state(red.team.id)).inventory['blood-contract']).toBe(1); // asking costs nothing
    expect((await state(red.team.id)).contractOffers).toBe(1);
  });

  it('a team without a Blood Contract gets no offer', async () => {
    expect(await contractOffer(handle!.db, green)).toEqual({ ok: false, reason: 'you do not have a Blood Contract' });
    expect((await viewForTeam(handle!.db, green)).state.contractOffer).toBeNull();
  });

  it('binds the target to the picked task: its room is locked with its progress kept, the coin and the offer are gone', async () => {
    const [card] = await offerOf(red);
    expect(await cast(red, card!.id, green.team.id)).toMatchObject({ ok: true, outcome: 'applied', detail: { task: card!.id, title: card!.title }, teams: [red.team.id, green.team.id].sort() });
    const g = await state(green.team.id);
    expect(g.contract).toMatchObject({ taskId: card!.id, progress: {}, lockedRoom: t1, by: red.team.id });
    expect(g.contract!.task.title).toBe(card!.title);
    expect(g.progress).toEqual({ bones: 2 });
    const r = await state(red.team.id);
    expect(r.inventory['blood-contract'] ?? 0).toBe(0);
    expect(r.contractOffer).toBeNull();
    const view = (await viewForTeam(handle!.db, green)).state.contract!;
    expect(view).toMatchObject({ title: card!.title, have: 0, lockedRoom: t1 });
    expect(view.need).toBeGreaterThan(10);
    expect((await viewForTeam(handle!.db, red)).state.contract).toBeNull();
  });

  it('a target standing in a finished room is bound with no room locked', async () => {
    await put(green.team.id, { currentRoom: t1, currentRoomDone: true, completed: [t1], visited: [lab.entry, t1] });
    const [card] = await offerOf(red);
    expect((await cast(red, card!.id, green.team.id)).ok).toBe(true);
    expect((await state(green.team.id)).contract!.lockedRoom).toBeNull();
  });

  it('refuses without an offer, a task outside the offer, an already bound or finished team — and keeps the coin', async () => {
    expect(await cast(red, 'zulrah', green.team.id)).toEqual({ ok: false, reason: 'ask for the contract tasks first' });
    const offer = await offerOf(red);
    const outside = ['zulrah', 'vorkath', 'barrows', 'sarachnis'].find((id) => !offer.some((c) => c.id === id))!;
    expect(await cast(red, outside, green.team.id)).toEqual({ ok: false, reason: 'that task is not one of the three offered' });
    expect(await cast(red, 'nope', green.team.id)).toEqual({ ok: false, reason: 'that task is not one of the three offered' });
    expect(await cast(red, offer[0]!.id, red.team.id)).toEqual({ ok: false, reason: 'pick another team' });
    await put(green.team.id, { currentRoom: t1, finished: true });
    expect(await cast(red, offer[0]!.id, green.team.id)).toEqual({ ok: false, reason: 'that team has finished the dungeon' });
    expect((await state(red.team.id)).inventory['blood-contract']).toBe(1);
    expect((await state(red.team.id)).contractOffer!.tasks).toEqual(offer.map((c) => c.id));
  });

  it('one contract per team: of two teams casting on the same target at once exactly one lands, the other keeps its coin', async () => {
    const [a] = await offerOf(red);
    const [b] = await offerOf(blue);
    const results = await Promise.all([cast(red, a!.id, green.team.id), cast(blue, b!.id, green.team.id)]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toEqual({ ok: false, reason: 'that team is already under a Blood Contract' });
    const coins = [(await state(red.team.id)).inventory['blood-contract'] ?? 0, (await state(blue.team.id)).inventory['blood-contract'] ?? 0].sort();
    expect(coins).toEqual([0, 1]);
  });

  it('a Shield blocks it: no contract, both the coin and the Shield are spent, the next coin rolls a new offer', async () => {
    await put(red.team.id, { currentRoom: t1, visited: [lab.entry, t1], inventory: { 'blood-contract': 2 } });
    await put(green.team.id, { currentRoom: t1, currentRoomDone: false, visited: [lab.entry, t1], inventory: { shield: 1 } });
    const first = await offerOf(red);
    expect(await cast(red, first[0]!.id, green.team.id)).toMatchObject({ ok: true, outcome: 'blocked:shield' });
    const g = await state(green.team.id);
    expect(g.contract).toBeNull();
    expect(g.inventory.shield ?? 0).toBe(0);
    expect((await state(red.team.id)).inventory['blood-contract']).toBe(1);
    expect((await viewForTeam(handle!.db, red)).state.contractOffer).toBeNull(); // the spent coin voided the offer
    const second = await offerOf(red);
    expect(second).toHaveLength(3);
    expect((await state(red.team.id)).contractOffers).toBe(2);
  });

  it('a Mirror Charm sends it back: the caster is bound instead, by the team it aimed at', async () => {
    await put(green.team.id, { currentRoom: t1, currentRoomDone: false, visited: [lab.entry, t1], inventory: { 'mirror-charm': 1 } });
    const [card] = await offerOf(red);
    expect(await cast(red, card!.id, green.team.id)).toMatchObject({ ok: true, outcome: 'reflected', detail: { reflected: 'applied', effect: 'applied' } });
    expect((await state(green.team.id)).contract).toBeNull();
    expect((await state(red.team.id)).contract).toMatchObject({ taskId: card!.id, by: green.team.id, lockedRoom: t1 });
  });

  it('a reflected contract on a caster already under one does nothing', async () => {
    await put(green.team.id, { currentRoom: t1, visited: [lab.entry, t1], inventory: { 'mirror-charm': 1 } });
    const [card] = await offerOf(red);
    const mine = { id: 'old', task: { title: 'Old', options: [[{ items: ['kill:Zulrah'], count: 5 }]] }, progress: { 'kill:zulrah': 2 }, lockedRoom: null, by: blue.team.id };
    await put(red.team.id, { ...(await state(red.team.id)), contract: mine });
    expect(await cast(red, card!.id, green.team.id)).toMatchObject({ ok: true, outcome: 'reflected', detail: { effect: 'no-effect' } });
    expect((await state(red.team.id)).contract).toEqual(mine);
  });

  describe('tracking and unlock (contract-03)', () => {
    let userId = '';
    beforeAll(async () => {
      const [u] = await handle!.db.insert(schema.users).values({ keycloakSub: `contract-03-${Date.now()}`, username: `c03-${Date.now()}`, rsn: 'Killer' }).returning();
      userId = u!.id;
    });
    afterAll(async () => { if (userId) await handle!.db.delete(schema.users).where(eq(schema.users.id, userId)); });
    const kill = (ctx: GameContext, boss: string, count: number) => recordKill(handle!.db, ctx, userId, { type: 'KILL_COUNT', playerName: 'Killer', boss, count, seconds: null }, { boss, count });
    const bind = async (count = 3) => put(green.team.id, { currentRoom: t1, currentRoomDone: false, visited: [lab.entry, t1], progress: { bones: 2 }, contract: { id: 'c', taskId: 'zulrah', task: killTask(`Kill Zulrah ${count} times`, 'Zulrah', count), progress: {}, lockedRoom: t1, by: red.team.id } });

    it('kills count for the contract, the room stays frozen; the last kill clears it and both teams read the line', async () => {
      await bind(3);
      expect(await kill(green, 'Zulrah', 100)).toMatchObject({ counted: [{ name: 'kill:Zulrah', quantity: 1, tracker: 'contract' }], roomDone: false });
      expect((await viewForTeam(handle!.db, green)).state.contract).toMatchObject({ have: 1, need: 3, lockedRoom: t1 });
      expect((await kill(green, 'Vorkath', 5)).counted).toEqual([]); // not the contract's boss
      const last = await kill(green, 'Zulrah', 102);
      expect(last).toMatchObject({ counted: [{ quantity: 2, tracker: 'contract' }], fulfilled: true });
      const g = await state(green.team.id);
      expect(g.contract).toBeNull();
      expect(g.progress).toEqual({ bones: 2 }); // the frozen task's progress is intact
      expect((await viewForTeam(handle!.db, green)).state.contract).toBeNull();
      expect((await feedForTeam(handle!.db, green))[0]!.text).toBe('Blood Contract fulfilled (Kill Zulrah 3 times): your dungeon tasks are open again.');
      expect((await feedForTeam(handle!.db, red))[0]!.text).toBe("Green's Blood Contract was fulfilled.");
      expect((await feedForTeam(handle!.db, blue)).some((e) => /Blood Contract/.test(e.text))).toBe(false);
    });

    it('the dungeon master can lift a contract: the tasks resume, both teams read it; a free team is refused', async () => {
      await bind(50);
      await kill(green, 'Zulrah', 7);
      expect(await clearContract(handle!.db, green.team.id)).toMatchObject({ teamId: green.team.id, title: 'Kill Zulrah 50 times', taskId: 'zulrah', by: red.team.id });
      const g = await state(green.team.id);
      expect(g.contract).toBeNull();
      expect(g.progress).toEqual({ bones: 2 });
      expect((await feedForTeam(handle!.db, green))[0]!.text).toMatch(/Blood Contract lifted by the dungeon master/);
      expect((await feedForTeam(handle!.db, red))[0]!.text).toBe("Green's Blood Contract was lifted by the dungeon master.");
      await expect(clearContract(handle!.db, green.team.id)).rejects.toThrow('this team is under no Blood Contract');
    });

    it('the cast shows in both feeds, the target reads what it must do', async () => {
      const [card] = await offerOf(red);
      await cast(red, card!.id, green.team.id);
      expect((await feedForTeam(handle!.db, red))[0]!.text).toBe(`Your team used a Blood Contract on Green: their dungeon is frozen until they: ${card!.title}.`);
      expect((await feedForTeam(handle!.db, green))[0]!.text).toMatch(new RegExp(`used a Blood Contract on you: your dungeon is frozen until you: ${card!.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\.$`));
    });
  });

  it('the caster name is hidden from the target unless the rules reveal attackers', async () => {
    const [card] = await offerOf(red);
    await cast(red, card!.id, green.team.id);
    expect((await viewForTeam(handle!.db, green)).state.contract!.by).toBe(DEFAULT_RULES.hostile.revealAttacker ? red.team.id : undefined);
    const other = { ...green, rules: { ...DEFAULT_RULES, hostile: { ...DEFAULT_RULES.hostile, revealAttacker: !DEFAULT_RULES.hostile.revealAttacker } } };
    expect((await viewForTeam(handle!.db, other)).state.contract!.by).toBe(DEFAULT_RULES.hostile.revealAttacker ? undefined : red.team.id);
  });
});
