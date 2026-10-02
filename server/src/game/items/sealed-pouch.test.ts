import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { takeOut, useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;

/** item-08: Sealed Pouch through the pipeline, the pouch against a Thief's Hand, and take-out. */
describe.skipIf(!handle)('sealed pouch', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let green: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-08 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = async (name: string) => (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team('Red'), rules: DEFAULT_RULES };
    green = { event, board, team: await team('Green'), rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (teamId: string, extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoomDone: true, ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async (teamId: string) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state as TeamState;
  const logged = async () => handle!.db.select().from(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
  const seal = (item: string) => useItem(handle!.db, red, { userId: null, item: 'sealed-pouch', target: { item } });
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put(red.team.id, { inventory: { 'sealed-pouch': 2, shield: 1, 'swap-stone': 1, 'smoke-bomb': 1 }, pouched: { 'smoke-bomb': 1 } });
    await put(green.team.id, {});
  });

  it('seals a Shield: the pouch is spent, the Shield stays in the inventory and is marked pouched', async () => {
    expect(await seal('shield')).toMatchObject({ ok: true, outcome: 'applied', detail: { sealed: 'shield' }, teams: [red.team.id] });
    expect(await state(red.team.id)).toMatchObject({ inventory: { 'sealed-pouch': 1, shield: 1 }, pouched: { shield: 1, 'smoke-bomb': 1 } });
    expect(await logged()).toMatchObject([{ item: 'sealed-pouch', outcome: 'applied', target: { item: 'shield' }, detail: { sealed: 'shield' } }]);
  });

  it('refuses (pouch kept) a legendary, another pouch, an all-sealed item and an item the team lacks', async () => {
    for (const item of ['swap-stone', 'sealed-pouch', 'smoke-bomb', 'cloak']) expect(await seal(item)).toEqual({ ok: false, reason: 'nothing to protect' });
    expect(await useItem(handle!.db, red, { userId: null, item: 'sealed-pouch' })).toEqual({ ok: false, reason: 'pick one of your items' });
    expect((await state(red.team.id)).inventory['sealed-pouch']).toBe(2);
    expect(await logged()).toEqual([]);
  });

  it("a Thief's Hand never takes the sealed unit: with 2 Lockpick Sets, 1 sealed, exactly the loose one goes", async () => {
    await put(red.team.id, { inventory: { 'lockpick-set': 2 }, pouched: { 'lockpick-set': 1 } });
    await put(green.team.id, { inventory: { 'thiefs-hand': 2 } });
    const steal = () => useItem(handle!.db, green, { userId: null, item: 'thiefs-hand', target: { team: red.team.id } });
    expect(await steal()).toMatchObject({ ok: true, outcome: 'applied', detail: { stole: 'lockpick-set' } });
    expect(await state(red.team.id)).toMatchObject({ inventory: { 'lockpick-set': 1 }, pouched: { 'lockpick-set': 1 } });
    expect(await steal()).toMatchObject({ ok: true, outcome: 'no-effect' });
    expect(await state(red.team.id)).toMatchObject({ inventory: { 'lockpick-set': 1 }, pouched: { 'lockpick-set': 1 } });
  });

  it('using the sealed item spends the loose unit first; the last unit leaves the pouch with it', async () => {
    await put(red.team.id, { inventory: { 'tracking-rune': 2 }, pouched: { 'tracking-rune': 1 } });
    const rune = () => useItem(handle!.db, red, { userId: null, item: 'tracking-rune' });
    expect((await rune()).ok).toBe(true);
    expect(await state(red.team.id)).toMatchObject({ inventory: { 'tracking-rune': 1 }, pouched: { 'tracking-rune': 1 } });
    expect((await rune()).ok).toBe(true);
    expect(await state(red.team.id)).toMatchObject({ inventory: { 'tracking-rune': 0 }, pouched: { 'tracking-rune': 0 } });
  });

  it('take-out frees the unit and discards the pouch; nothing sealed → refused; logged as a sealed-pouch row', async () => {
    expect(await takeOut(handle!.db, red, 'smoke-bomb', null)).toMatchObject({ ok: true, outcome: 'applied', detail: { takeOut: 'smoke-bomb' }, teams: [red.team.id] });
    expect(await state(red.team.id)).toMatchObject({ inventory: { 'sealed-pouch': 2, 'smoke-bomb': 1 }, pouched: { 'smoke-bomb': 0 } });
    expect(await takeOut(handle!.db, red, 'smoke-bomb', null)).toEqual({ ok: false, reason: 'no Smoke Bomb is sealed in a pouch' });
    expect(await takeOut(handle!.db, red, 'shield', null)).toEqual({ ok: false, reason: 'no Shield is sealed in a pouch' });
    expect(await logged()).toMatchObject([{ item: 'sealed-pouch', target: { item: 'smoke-bomb' }, detail: { takeOut: 'smoke-bomb' } }]);
  });
});
