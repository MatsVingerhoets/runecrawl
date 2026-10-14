import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { lockedDoor } from './boards/probe.js';
import { STALE } from './service.js';
import { ITEM_HANDLERS, type ItemHandlers } from './items/index.js';
import type { GameContext } from './service.js';
import { parseTarget, useItem, useKeyForTeam } from './useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const door = lockedDoor(board);

/** sys-04: one pipeline for every item — ownership, target shape, validate before consume, arm, log, touched teams. */
describe.skipIf(!handle)('useItem', () => {
  let event: typeof schema.events.$inferSelect;
  let other: typeof schema.events.$inferSelect;
  let red: GameContext;
  let greenId = '';
  let strangerId = '';

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'sys-04 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    [other] = (await db.insert(schema.events).values({ name: 'sys-04 other', boardId: board.id, status: 'finished' }).returning()) as [typeof other];
    const team = async (eventId: string, name: string) => (await db.insert(schema.teams).values({ eventId, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team(event.id, 'Red'), rules: DEFAULT_RULES };
    greenId = (await team(event.id, 'Green')).id;
    strangerId = (await team(other.id, 'Stranger')).id;
  });

  afterAll(async () => {
    for (const e of [event, other]) if (e) await handle!.db.delete(schema.events).where(eq(schema.events.id, e.id));
    await handle!.close();
  });

  const put = async (teamId: string, extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoom: door.from, currentRoomDone: true, ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async (teamId: string) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state as TeamState;
  const logged = async () => handle!.db.select().from(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));

  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put(red.team.id, {});
    await put(greenId, {});
  });

  /** Test handlers next to the real ones: a refusing Footprints, an aimed Thief's Hand, an armable Greedy Hands. */
  const handlers: ItemHandlers = {
    ...ITEM_HANDLERS,
    footprints: { validate: () => 'nothing to see there', apply: () => ({ outcome: 'applied' }) },
    'smoke-bomb': { apply: () => ({ outcome: 'applied', detail: { puff: true } }) },
    'greedy-hands': {},
    'thiefs-hand': {
      apply: ({ hostile }, { get, set }) => {
        const victim = get(hostile!.victim);
        set(hostile!.victim, { ...victim, inventory: { ...victim.inventory, footprints: 0 } });
        return { outcome: 'applied', detail: { took: 'footprints' } };
      },
    },
    // hostile stubs (sys-05): a team-targeted curse and a relocation, both marking whoever they land on
    'curse-of-burden': {
      apply: ({ hostile }, { get, set }) => (set(hostile!.victim, { ...get(hostile!.victim), progress: { cursed: 1 } }), { outcome: 'applied' }),
    },
    'swap-stone': {
      apply: ({ hostile }, { get, set }) => (set(hostile!.victim, { ...get(hostile!.victim), progress: { swapped: 1 } }), { outcome: 'applied' }),
    },
  };

  it('checks the target shape against the registry', () => {
    expect(parseTarget('none', { room: 'x' })).toEqual({ ok: true, target: {} });
    expect(parseTarget('room', {})).toEqual({ ok: false, reason: 'pick a room' });
    expect(parseTarget('direction', { direction: 'up' })).toEqual({ ok: false, reason: 'pick a direction' });
    expect(parseTarget('team+task', { team: 't', task: 'k', extra: 1 })).toEqual({ ok: true, target: { team: 't', task: 'k' } });
    expect(parseTarget('adjacent-gate', 'nonsense')).toEqual({ ok: false, reason: 'pick a door' });
  });

  it('refuses unknown, held, unbuilt and unowned items without writing anything', async () => {
    await put(red.team.id, { inventory: { shield: 1, 'bait-chest': 1 } });
    expect(await useItem(handle!.db, red, { userId: null, item: 'banana' })).toEqual({ ok: false, reason: 'unknown item' });
    expect(await useItem(handle!.db, red, { userId: null, item: 'shield' })).toEqual({ ok: false, reason: 'this works on its own while you carry it' });
    expect(await useItem(handle!.db, red, { userId: null, item: 'bait-chest' })).toEqual({ ok: false, reason: 'not usable yet' });
    expect(await useItem(handle!.db, red, { userId: null, item: 'smoke-bomb' }, handlers)).toEqual({ ok: false, reason: 'you do not have this item' });
    expect((await state(red.team.id)).inventory).toEqual({ shield: 1, 'bait-chest': 1 });
    expect(await logged()).toEqual([]);
  });

  it('keeps the item when the handler refuses; a successful use consumes exactly one and logs one row', async () => {
    await put(red.team.id, { inventory: { footprints: 2, 'smoke-bomb': 2 } });
    expect(await useItem(handle!.db, red, { userId: null, item: 'footprints', target: { room: door.to } }, handlers)).toEqual({ ok: false, reason: 'nothing to see there' });
    expect((await state(red.team.id)).inventory.footprints).toBe(2);

    const used = await useItem(handle!.db, red, { userId: null, item: 'smoke-bomb' }, handlers);
    expect(used).toMatchObject({ ok: true, outcome: 'applied', detail: { puff: true }, teams: [red.team.id] });
    expect((await state(red.team.id)).inventory).toEqual({ footprints: 2, 'smoke-bomb': 1 });
    expect(await logged()).toMatchObject([{ teamId: red.team.id, item: 'smoke-bomb', outcome: 'applied', target: {}, targetTeamId: null, detail: { puff: true } }]);
  });

  it('arms an arm item: it leaves the inventory (cannot be stolen) and waits in `armed`', async () => {
    await put(red.team.id, { inventory: { 'greedy-hands': 1 } });
    expect(await useItem(handle!.db, red, { userId: null, item: 'greedy-hands' }, handlers)).toMatchObject({ ok: true, outcome: 'armed' });
    const s = await state(red.team.id);
    expect(s.inventory['greedy-hands']).toBe(0);
    expect(s.armed).toEqual([{ item: 'greedy-hands', since: expect.any(String) }]);
  });

  it('takes a pouched unit out of the pouch first', async () => {
    await put(red.team.id, { inventory: { 'smoke-bomb': 1 }, pouched: { 'smoke-bomb': 1 } });
    expect((await useItem(handle!.db, red, { userId: null, item: 'smoke-bomb' }, handlers)).ok).toBe(true);
    const s = await state(red.team.id);
    expect(s.inventory['smoke-bomb']).toBe(0);
    expect(s.pouched['smoke-bomb']).toBe(0);
  });

  it('only aims at other teams of the same event, and reports every team it changed', async () => {
    await put(red.team.id, { inventory: { 'thiefs-hand': 2 } });
    await put(greenId, { inventory: { footprints: 1 } });
    const hand = (team: string) => useItem(handle!.db, red, { userId: null, item: 'thiefs-hand', target: { team } }, handlers);
    expect(await hand(red.team.id)).toEqual({ ok: false, reason: 'pick another team' });
    expect(await hand(strangerId)).toEqual({ ok: false, reason: 'no such team in this event' });
    expect(await hand('x')).toEqual({ ok: false, reason: 'no such team in this event' }); // malformed id: a refusal, never a 500
    expect((await state(red.team.id)).inventory['thiefs-hand']).toBe(2);

    const r = await hand(greenId);
    expect(r).toMatchObject({ ok: true, teams: [red.team.id, greenId].sort() });
    expect((await state(greenId)).inventory.footprints).toBe(0);
    expect(await logged()).toMatchObject([{ item: 'thiefs-hand', targetTeamId: greenId, detail: { took: 'footprints' } }]);
  });

  it('opens a door with the key through the pipeline; two taps on one key open it once', async () => {
    await put(red.team.id, { inventory: { [door.key]: 1 } });
    const [a, b] = await Promise.all([useKeyForTeam(handle!.db, red, door.to, null), useKeyForTeam(handle!.db, red, door.to, null)]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    expect([a, b].find((x) => !x.ok)).toEqual({ ok: false, reason: 'door already open' });
    const s = await state(red.team.id);
    expect(s.inventory[door.key]).toBe(0);
    expect(s.openedDoors).toHaveLength(1);
    expect(await logged()).toHaveLength(1);
  });

  it('a rune only opens the barrier of its kind', async () => {
    const wrong = door.key === 'rune:shortcut' ? 'rune:vault' : 'rune:shortcut';
    await put(red.team.id, { inventory: { [wrong]: 1 } });
    expect(await useItem(handle!.db, red, { userId: null, item: wrong, target: { to: door.to } })).toEqual({ ok: false, reason: `that barrier takes ${door.key}` });
    expect((await state(red.team.id)).inventory[wrong]).toBe(1);
  });

  it('two members spend the same item on the same board at once: one use lands, the other is stale and keeps its unit (sys-16)', async () => {
    await put(red.team.id, { inventory: { 'smoke-bomb': 2 } });
    const rev = (await state(red.team.id)).rev;
    const tap = () => useItem(handle!.db, red, { userId: null, item: 'smoke-bomb', rev }, handlers);
    const [a, b] = await Promise.all([tap(), tap()]);
    expect([a.ok, b.ok].sort()).toEqual([false, true]);
    expect([a, b].find((x) => !x.ok)).toEqual({ ok: false, reason: STALE });
    expect((await state(red.team.id)).inventory['smoke-bomb']).toBe(1);
    expect(await logged()).toHaveLength(1);
  });

  describe('hostile items go through Portal Anchor, Mirror Charm and Shield (sys-05)', () => {
    const attack = (item: string) => useItem(handle!.db, red, { userId: null, item, target: { team: greenId } }, handlers);

    it('Shield + Mirror: the Mirror reflects the curse onto the user and the Shield stays', async () => {
      await put(red.team.id, { inventory: { 'curse-of-burden': 1 } });
      await put(greenId, { inventory: { shield: 1, 'mirror-charm': 1 } });
      expect(await attack('curse-of-burden')).toMatchObject({ ok: true, outcome: 'reflected', teams: [red.team.id, greenId].sort() });
      const [r, g] = [await state(red.team.id), await state(greenId)];
      expect(r).toMatchObject({ inventory: { 'curse-of-burden': 0 }, progress: { cursed: 1 } });
      expect(g).toMatchObject({ inventory: { shield: 1, 'mirror-charm': 0 }, progress: {} });
      expect(await logged()).toMatchObject([{ outcome: 'reflected', targetTeamId: greenId, detail: { spent: [{ team: greenId, item: 'mirror-charm' }], reflected: 'applied' } }]);
    });

    it("a reflected curse meets the user's own Shield: nobody is cursed, one unit spent on each side", async () => {
      await put(red.team.id, { inventory: { 'curse-of-burden': 1, shield: 1, 'mirror-charm': 1 } });
      await put(greenId, { inventory: { 'mirror-charm': 1 } });
      expect(await attack('curse-of-burden')).toMatchObject({ ok: true, outcome: 'reflected', detail: { reflected: 'blocked:shield' } });
      expect(await state(red.team.id)).toMatchObject({ inventory: { shield: 0, 'mirror-charm': 1 }, progress: {} }); // never reflected back again
      expect(await state(greenId)).toMatchObject({ inventory: { 'mirror-charm': 0 }, progress: {} });
    });

    it('Swap Stone skips the Mirror and is stopped by the Shield; a Portal Anchor alone does not stop a curse', async () => {
      await put(red.team.id, { inventory: { 'swap-stone': 1, 'curse-of-burden': 1 } });
      await put(greenId, { inventory: { shield: 1, 'mirror-charm': 1 } });
      expect(await attack('swap-stone')).toMatchObject({ ok: true, outcome: 'blocked:shield' });
      expect(await state(greenId)).toMatchObject({ inventory: { shield: 0, 'mirror-charm': 1 }, progress: {} });

      await put(greenId, { inventory: { 'portal-anchor': 1 } });
      expect(await attack('curse-of-burden')).toMatchObject({ ok: true, outcome: 'applied' });
      expect(await state(greenId)).toMatchObject({ inventory: { 'portal-anchor': 1 }, progress: { cursed: 1 } });
    });

    it('two curses at the same moment against one Shield: exactly one is blocked', async () => {
      await put(red.team.id, { inventory: { 'curse-of-burden': 2 } });
      await put(greenId, { inventory: { shield: 1 } });
      const results = await Promise.all([attack('curse-of-burden'), attack('curse-of-burden')]);
      expect(results.map((r) => (r.ok ? r.outcome : r.reason)).sort()).toEqual(['applied', 'blocked:shield']);
      expect(await state(greenId)).toMatchObject({ inventory: { shield: 0 }, progress: { cursed: 1 } });
      expect(await logged()).toHaveLength(2);
    });

    it('a pouched Shield still protects; the unsealed unit is spent first', async () => {
      await put(red.team.id, { inventory: { 'curse-of-burden': 1 } });
      await put(greenId, { inventory: { shield: 2 }, pouched: { shield: 1 } });
      expect(await attack('curse-of-burden')).toMatchObject({ ok: true, outcome: 'blocked:shield' });
      expect(await state(greenId)).toMatchObject({ inventory: { shield: 1 }, pouched: { shield: 1 } });
    });
  });
});
