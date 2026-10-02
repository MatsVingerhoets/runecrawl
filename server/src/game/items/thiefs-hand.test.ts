import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;

/** item-07: Thief's Hand through the pipeline and the hostile chain. */
describe.skipIf(!handle)("thief's hand", () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let green: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-07 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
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
  const steal = () => useItem(handle!.db, red, { userId: null, item: 'thiefs-hand', target: { team: green.team.id } });
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put(red.team.id, { inventory: { 'thiefs-hand': 1 } });
    await put(green.team.id, {});
  });

  it('takes exactly one loose, stealable unit; legendary and sealed units are never taken; the response names only the stolen item', async () => {
    await put(green.team.id, { inventory: { 'lockpick-set': 2, 'swap-stone': 1, 'smoke-bomb': 1, 'mirror-charm': 0 }, pouched: { 'smoke-bomb': 1 } });
    const r = await steal();
    expect(r).toMatchObject({ ok: true, outcome: 'applied', detail: { stole: 'lockpick-set', spent: [] }, teams: [red.team.id, green.team.id].sort() });
    expect(await state(green.team.id)).toMatchObject({ inventory: { 'lockpick-set': 1, 'swap-stone': 1, 'smoke-bomb': 1 }, pouched: { 'smoke-bomb': 1 } });
    expect(await state(red.team.id)).toMatchObject({ inventory: { 'thiefs-hand': 0, 'lockpick-set': 1 } });
    // the user's view carries nothing of Green's inventory
    const text = JSON.stringify(r.ok ? { view: r.view, detail: r.detail } : r);
    expect(text).not.toContain('swap-stone');
    expect(text).not.toContain('smoke-bomb');
    expect(await logged()).toMatchObject([{ item: 'thiefs-hand', targetTeamId: green.team.id, outcome: 'applied', detail: { stole: 'lockpick-set' } }]);
  });

  it('spends the hand even when there is nothing to steal (no-effect), so an empty bag cannot be probed for free', async () => {
    await put(green.team.id, { inventory: { 'swap-stone': 1, 'smoke-bomb': 1 }, pouched: { 'smoke-bomb': 1 } });
    expect(await steal()).toMatchObject({ ok: true, outcome: 'no-effect' });
    expect((await state(red.team.id)).inventory['thiefs-hand']).toBe(0);
    expect((await state(green.team.id)).inventory).toEqual({ 'swap-stone': 1, 'smoke-bomb': 1 });
    expect(await logged()).toMatchObject([{ outcome: 'no-effect' }]);
  });

  it('a Shield blocks it and is spent; nothing moves', async () => {
    await put(green.team.id, { inventory: { shield: 1, footprints: 2 } });
    expect(await steal()).toMatchObject({ ok: true, outcome: 'blocked:shield', detail: { spent: [{ team: green.team.id, item: 'shield' }] } });
    expect((await state(green.team.id)).inventory).toEqual({ shield: 0, footprints: 2 });
    expect((await state(red.team.id)).inventory).toEqual({ 'thiefs-hand': 0 });
  });

  it("a Mirror Charm turns it around: Green steals one of Red's loose units; Red's own pouch holds", async () => {
    await put(red.team.id, { inventory: { 'thiefs-hand': 1, cloak: 1, 'oracle-eye': 1 }, pouched: { 'oracle-eye': 1 } });
    await put(green.team.id, { inventory: { 'mirror-charm': 1, footprints: 1 } });
    expect(await steal()).toMatchObject({ ok: true, outcome: 'reflected', detail: { reflected: 'applied', effect: 'applied', stole: 'cloak' } });
    expect(await state(red.team.id)).toMatchObject({ inventory: { 'thiefs-hand': 0, cloak: 0, 'oracle-eye': 1 }, pouched: { 'oracle-eye': 1 } });
    expect(await state(green.team.id)).toMatchObject({ inventory: { 'mirror-charm': 0, footprints: 1, cloak: 1 } });
  });

  it('a reflected hand finds only legendaries on the user: no-effect for the target, the charm is still spent', async () => {
    await put(red.team.id, { inventory: { 'thiefs-hand': 1, 'swap-stone': 1 } });
    await put(green.team.id, { inventory: { 'mirror-charm': 1 } });
    expect(await steal()).toMatchObject({ ok: true, outcome: 'reflected', detail: { reflected: 'applied', effect: 'no-effect' } });
    expect((await state(red.team.id)).inventory).toEqual({ 'thiefs-hand': 0, 'swap-stone': 1 });
    expect((await state(green.team.id)).inventory).toEqual({ 'mirror-charm': 0 });
  });

  it('is count-weighted: over many uses an item held three to one is taken about three times as often', async () => {
    const taken: Record<string, number> = {};
    for (let i = 0; i < 60; i++) {
      await put(red.team.id, { inventory: { 'thiefs-hand': 1 } });
      await put(green.team.id, { inventory: { 'smoke-bomb': 3, 'lockpick-set': 1 } });
      const r = await steal();
      const stole = r.ok ? (r.detail.stole as string) : 'none';
      taken[stole] = (taken[stole] ?? 0) + 1;
    }
    expect(taken['smoke-bomb']).toBeGreaterThan(30);
    expect(taken['lockpick-set']).toBeGreaterThan(3);
    expect((taken['smoke-bomb'] ?? 0) + (taken['lockpick-set'] ?? 0)).toBe(60);
  });
});
